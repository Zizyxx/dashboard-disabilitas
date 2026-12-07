import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { classifyComplaint } from "@/lib/analytics";
import { requireApiAuth } from "@/lib/auth/server";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const classifySchema = z.object({
  text: z.string().min(3, "Teks pengaduan terlalu pendek").max(2500),
  openAgeDays: z.number().int().min(0).max(365).optional().default(0),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;
  const ip = getClientIp(req);
  const limit = checkRateLimit(`complaints-classify:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = classifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload klasifikasi tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const result = classifyComplaint(parsed.data.text, parsed.data.openAgeDays);
  return NextResponse.json(result);
}
