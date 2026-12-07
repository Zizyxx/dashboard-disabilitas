import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import { updateImprovementDecision } from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["DITETAPKAN", "DALAM_PELAKSANAAN", "SELESAI"]),
  progressNote: z.string().min(3, "Catatan progres minimal 3 karakter").max(500),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, "decisions:manage");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`decisions-patch:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 100 || /[^a-zA-Z0-9_-]/.test(id)) {
    return NextResponse.json({ error: "ID keputusan tidak valid" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input pembaruan pelaksanaan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = updateImprovementDecision(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Keputusan perbaikan tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ decision: updated });
}
