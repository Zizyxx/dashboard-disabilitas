import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import { getComplaintsAndSatisfactionData } from "@/lib/data/complaints";
import { createDemoSurvey } from "@/lib/data/demo-store";
import { parseFilters } from "@/lib/filters";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createSurveySchema = z.object({
  unitCode: z.string().min(1).max(20),
  disabilityType: z.enum(["TUNANETRA", "TUNARUNGU", "DAKSA", "NEURODIVERGEN", "LAINNYA"]),
  fisik: z.number().int().min(20).max(100),
  digital: z.number().int().min(20).max(100),
  petugas: z.number().int().min(20).max(100),
  akademik: z.number().int().min(20).max(100),
  comment: z.string().max(600).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "complaints:view");
  if ("error" in auth) return auth.error;

  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getComplaintsAndSatisfactionData(filters);
  return NextResponse.json(data.satisfaction);
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "survey:submit");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`survey-post:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman survei. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = createSurveySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data survei tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (!(await canUseDatabase())) {
    const demoCreated = createDemoSurvey(input);
    if (!demoCreated) {
      return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ survey: demoCreated }, { status: 201 });
  }

  try {
    const unit = await prisma.unit.findUnique({ where: { code: input.unitCode } });
    if (!unit) {
      return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
    }

    const overall = Math.round(
      (input.fisik + input.digital + input.petugas + input.akademik) / 4
    );
    const created = await prisma.satisfactionSurvey.create({
      data: {
        unitId: unit.id,
        disabilityType: input.disabilityType,
        fisik: input.fisik,
        digital: input.digital,
        petugas: input.petugas,
        akademik: input.akademik,
        overall,
        comment: input.comment?.trim() || null,
        submittedAt: new Date(),
      },
    });
    return NextResponse.json({ survey: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/satisfaction]", err);
    return NextResponse.json({ error: "Gagal menyimpan survei" }, { status: 500 });
  }
}
