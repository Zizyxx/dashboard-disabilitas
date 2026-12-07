import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/server";
import { getDigitalAuditData } from "@/lib/data/audits";
import {
  createDemoDigitalAudit,
  getDemoDigitalSystemsList,
} from "@/lib/data/demo-store";
import { createNotification } from "@/lib/data/portal-store";
import { parseFilters } from "@/lib/filters";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createDigitalAuditSchema = z.object({
  systemId: z.string().min(1).max(100),
  screenReader: z.number().int().min(0).max(100),
  keyboard: z.number().int().min(0).max(100),
  headingStructure: z.number().int().min(0).max(100),
  altText: z.number().int().min(0).max(100),
  colorContrast: z.number().int().min(0).max(100),
  findings: z.string().min(5, "Temuan teknis minimal 5 karakter").max(800),
  updatedUrl: z.string().max(240).optional(),
  evidenceRef: z.string().max(240).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "audit:digital:view");
  if ("error" in auth) return auth.error;

  const filters = parseFilters(req.nextUrl.searchParams);
  const data = await getDigitalAuditData(filters);
  return NextResponse.json({
    ...data,
    systems: getDemoDigitalSystemsList(),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "audit:write");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`digital-audit-post:${ip}`, 30, 60_000);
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

  const parsed = createDigitalAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data audit digital tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const initialValidationStatus =
    auth.session.role === "PETUGAS_UNIT" ? "MENUNGGU_VALIDASI" : "TERVALIDASI";
  if (!(await canUseDatabase())) {
    const created = createDemoDigitalAudit({
      ...input,
      auditor: auth.session.name,
      validationStatus: initialValidationStatus,
    });
    if (!created) {
      return NextResponse.json({ error: "Sistem digital tidak ditemukan" }, { status: 404 });
    }
    if (created.overall < 70 || initialValidationStatus === "MENUNGGU_VALIDASI") {
      createNotification({
        recipientRole: "PENGELOLA",
        title:
          initialValidationStatus === "MENUNGGU_VALIDASI"
            ? `Validasi Audit Digital (${created.systemName})`
            : `Audit Digital Perlu Perbaikan (${created.systemName})`,
        message: `Skor WCAG keseluruhan ${created.overall}/100 oleh ${auth.session.name}.`,
        linkHref: "/audit/digital",
      });
    }
    return NextResponse.json({ audit: created }, { status: 201 });
  }

  try {
    const sys = await prisma.digitalSystem.findUnique({ where: { id: input.systemId } });
    if (!sys) {
      return NextResponse.json({ error: "Sistem digital tidak ditemukan" }, { status: 404 });
    }

    if (input.updatedUrl && input.updatedUrl.trim()) {
      await prisma.digitalSystem.update({
        where: { id: sys.id },
        data: { url: input.updatedUrl.trim() },
      });
    }

    const overall = Math.round(
      (input.screenReader +
        input.keyboard +
        input.headingStructure +
        input.altText +
        input.colorContrast) /
        5
    );
    const created = await prisma.digitalAudit.create({
      data: {
        systemId: sys.id,
        screenReader: input.screenReader,
        keyboard: input.keyboard,
        headingStructure: input.headingStructure,
        altText: input.altText,
        colorContrast: input.colorContrast,
        overall,
        findings: input.findings.trim(),
        auditedAt: new Date(),
        auditor: auth.session.name,
      },
    });
    return NextResponse.json({ audit: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/audits/digital]", err);
    return NextResponse.json({ error: "Gagal menyimpan audit digital" }, { status: 500 });
  }
}
