import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import {
  getAssistanceRequestMeta,
  submitAssistanceClarification,
  updateAssistanceRequest,
} from "@/lib/data/portal-store";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const staffPatchSchema = z.object({
  action: z.literal("update").optional(),
  status: z.enum([
    "DIAJUKAN",
    "DIVERIFIKASI",
    "PERLU_KLARIFIKASI",
    "DIPROSES",
    "MENUNGGU_SUMBER_DAYA",
    "SELESAI",
  ]),
  staffNote: z.string().min(3, "Catatan minimal 3 karakter").max(500),
  assignedUnit: z.string().max(120).optional(),
  clarificationRequest: z.string().max(500).optional(),
});

const clarifyPatchSchema = z.object({
  action: z.literal("clarify"),
  clarificationReply: z.string().min(5, "Jawaban klarifikasi minimal 5 karakter").max(600),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { session } = auth;
  const ip = getClientIp(req);
  const limit = checkRateLimit(`assistance-patch:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 100 || /[^a-zA-Z0-9_-]/.test(id)) {
    return NextResponse.json({ error: "ID pengajuan tidak valid" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const clarifyParsed = clarifyPatchSchema.safeParse(body);
  if (clarifyParsed.success) {
    if (!hasPermission(session.role, "assistance:create") && !hasPermission(session.role, "assistance:manage")) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }
    const result = submitAssistanceClarification(
      id,
      session.email,
      clarifyParsed.data.clarificationReply
    );
    if (!result.ok) {
      if (result.reason === "not_found") {
        return NextResponse.json({ error: "Pengajuan bantuan tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda hanya dapat mengirim klarifikasi untuk pengajuan milik sendiri." },
        { status: 403 }
      );
    }
    return NextResponse.json({ request: result.item });
  }

  if (!hasPermission(session.role, "assistance:manage")) {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya pengelola atau petugas unit yang dapat memperbarui status pengajuan." },
      { status: 403 }
    );
  }

  const parsed = staffPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input pembaruan pengajuan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const meta = getAssistanceRequestMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Pengajuan bantuan tidak ditemukan" }, { status: 404 });
  }
  if (session.role === "PETUGAS_UNIT" && meta.unitCode !== session.unitCode) {
    return NextResponse.json(
      { error: "Petugas unit hanya berwenang memproses pengajuan pada unit kerjanya sendiri." },
      { status: 403 }
    );
  }

  const updated = updateAssistanceRequest(id, {
    status: parsed.data.status,
    staffNote: parsed.data.staffNote,
    assignedUnit: parsed.data.assignedUnit,
    clarificationRequest: parsed.data.clarificationRequest,
  });
  if (!updated) {
    return NextResponse.json({ error: "Pengajuan bantuan tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ request: updated });
}
