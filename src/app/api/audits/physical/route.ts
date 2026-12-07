import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import { getPhysicalAuditData } from "@/lib/data/audits";
import {
  createDemoPhysicalAudit,
  getDemoBuildingsList,
} from "@/lib/data/demo-store";
import { createNotification } from "@/lib/data/portal-store";
import { parseFilters } from "@/lib/filters";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createPhysicalAuditSchema = z.object({
  buildingId: z.string().min(1).max(100),
  component: z.enum(["RAMP", "LIFT", "TOILET", "GUIDING_BLOCK", "RUANG_LAYANAN"]),
  score: z.number().int().min(0).max(100),
  finding: z.string().min(5, "Temuan lapangan minimal 5 karakter").max(600),
  recommendation: z.string().min(5, "Rekomendasi minimal 5 karakter").max(600),
  evidenceRef: z.string().max(240).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "audit:physical:view");
  if ("error" in auth) return auth.error;

  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getPhysicalAuditData(filters);
  return NextResponse.json({
    ...data,
    buildings: getDemoBuildingsList(),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "audit:write");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`physical-audit-post:${ip}`, 30, 60_000);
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

  const parsed = createPhysicalAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data audit fisik tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const initialValidationStatus =
    auth.session.role === "PETUGAS_UNIT" ? "MENUNGGU_VALIDASI" : "TERVALIDASI";
  if (!(await canUseDatabase())) {
    const bld = getDemoBuildingsList().find((b) => b.id === input.buildingId);
    if (!bld) {
      return NextResponse.json({ error: "Gedung tidak ditemukan" }, { status: 404 });
    }
    if (
      auth.session.role === "PETUGAS_UNIT" &&
      bld.unitCode !== auth.session.unitCode
    ) {
      return NextResponse.json(
        { error: "Petugas unit hanya dapat mencatat audit fisik gedung pada unit kerjanya sendiri." },
        { status: 403 }
      );
    }
    const created = createDemoPhysicalAudit({
      ...input,
      auditor: auth.session.name,
      validationStatus: initialValidationStatus,
    });
    if (!created) {
      return NextResponse.json({ error: "Gedung tidak ditemukan" }, { status: 404 });
    }
    if (created.score < 70 || initialValidationStatus === "MENUNGGU_VALIDASI") {
      createNotification({
        recipientRole: "PENGELOLA",
        title:
          initialValidationStatus === "MENUNGGU_VALIDASI"
            ? `Validasi Audit Fisik (${created.building})`
            : `Temuan Audit Fisik Kritis (${created.building})`,
        message: `Komponen ${created.component} mencatat skor ${created.score}% oleh ${auth.session.name}.`,
        linkHref: "/audit/physical",
      });
    }
    return NextResponse.json({ audit: created }, { status: 201 });
  }

  try {
    const building = await prisma.building.findUnique({
      where: { id: input.buildingId },
      include: { unit: { select: { code: true } } },
    });
    if (!building) {
      return NextResponse.json({ error: "Gedung tidak ditemukan" }, { status: 404 });
    }
    if (
      auth.session.role === "PETUGAS_UNIT" &&
      building.unit.code !== auth.session.unitCode
    ) {
      return NextResponse.json(
        { error: "Petugas unit hanya dapat mencatat audit fisik gedung pada unit kerjanya sendiri." },
        { status: 403 }
      );
    }

    const created = await prisma.physicalAudit.create({
      data: {
        buildingId: building.id,
        component: input.component,
        score: input.score,
        finding: input.finding.trim(),
        recommendation: input.recommendation.trim(),
        auditedAt: new Date(),
        auditor: auth.session.name,
      },
    });
    return NextResponse.json({ audit: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/audits/physical]", err);
    return NextResponse.json({ error: "Gagal menyimpan audit fisik" }, { status: 500 });
  }
}
