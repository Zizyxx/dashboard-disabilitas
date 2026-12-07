import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import { getDemoUnitsList } from "@/lib/data/demo-store";
import { createDosenSupport, listDosenSupports } from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createDosenSupportSchema = z.object({
  unitCode: z.string().min(1).max(20),
  courseName: z.string().min(4, "Nama mata kuliah minimal 4 karakter").max(160),
  accommodationType: z.string().min(4, "Jenis dukungan minimal 4 karakter").max(160),
  studentCount: z.number().int().min(1).max(100),
  notes: z.string().min(8, "Catatan pelaksanaan minimal 8 karakter").max(1000),
  needsPldFacilitation: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, "dosen:support_log");
  if ("error" in auth) return auth.error;

  const { session } = auth;
  const canViewAll = hasPermission(session.role, "dashboard:view");
  const records = listDosenSupports(canViewAll ? undefined : session.email);
  return NextResponse.json({ records });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "dosen:support_log");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`dosen-support-post:${ip}`, 30, 60_000);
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

  const parsed = createDosenSupportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data catatan dukungan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const unit = getDemoUnitsList().find((u) => u.code === parsed.data.unitCode);
  if (!unit) {
    return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
  }

  const created = createDosenSupport({
    lecturerEmail: auth.session.email,
    lecturerName: auth.session.name,
    unitCode: unit.code,
    unitName: unit.shortName,
    courseName: parsed.data.courseName,
    accommodationType: parsed.data.accommodationType,
    studentCount: parsed.data.studentCount,
    notes: parsed.data.notes,
    needsPldFacilitation: parsed.data.needsPldFacilitation,
  });

  return NextResponse.json({ record: created }, { status: 201 });
}
