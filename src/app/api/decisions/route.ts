import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import {
  createImprovementDecision,
  getDecisionsAndReviews,
  markInsightReviewed,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("review_insight"),
    insightId: z.string().min(2).max(120),
  }),
  z.object({
    action: z.literal("create_decision"),
    insightId: z.string().max(120).optional(),
    insightTitle: z.string().min(5, "Judul keputusan minimal 5 karakter").max(200),
    priority: z.enum(["Tinggi", "Sedang", "Rendah"]),
    picUnit: z.string().min(2, "PIC unit wajib diisi").max(120),
    directive: z.string().min(10, "Arahan perbaikan minimal 10 karakter").max(1000),
  }),
]);

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "ai:view");
  if ("error" in auth) return auth.error;

  return NextResponse.json(getDecisionsAndReviews());
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "decisions:manage");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`decisions-post:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input keputusan atau tinjauan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "review_insight") {
    const res = markInsightReviewed(parsed.data.insightId);
    return NextResponse.json(res);
  }

  const created = createImprovementDecision({
    insightId: parsed.data.insightId,
    insightTitle: parsed.data.insightTitle,
    priority: parsed.data.priority,
    picUnit: parsed.data.picUnit,
    directive: parsed.data.directive,
    decidedBy: auth.session.name,
  });

  return NextResponse.json({ decision: created }, { status: 201 });
}
