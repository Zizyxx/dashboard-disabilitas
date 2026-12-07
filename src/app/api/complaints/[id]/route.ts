import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import { getDemoComplaintMeta, updateDemoComplaint } from "@/lib/data/demo-store";
import { createNotification } from "@/lib/data/portal-store";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["PROSES", "DITANGANI", "SELESAI"]),
  note: z.string().min(3, "Catatan minimal 3 karakter").max(500),
  actor: z.string().min(2).max(100).optional(),
  escalate: z.boolean().optional(),
  category: z.enum(["DIGITAL", "FISIK", "AKADEMIK", "KOMUNIKASI", "TATA_KELOLA"]).optional(),
  urgency: z.enum(["TINGGI", "SEDANG", "RENDAH"]).optional(),
  evidenceRef: z.string().max(240).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { session } = auth;
  const canManage = hasPermission(session.role, "complaint:manage");
  const canConfirmOwn = hasPermission(session.role, "complaint:confirm_own");

  if (!canManage && !canConfirmOwn) {
    return NextResponse.json(
      { error: "Akses ditolak. Peran Anda tidak berhak memperbarui status tiket." },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`complaints-patch:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 100 || /[^a-zA-Z0-9_-]/.test(id)) {
    return NextResponse.json({ error: "ID tiket tidak valid" }, { status: 400 });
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
      { error: "Input pembaruan status tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!canManage && parsed.data.status === "DITANGANI") {
    return NextResponse.json(
      { error: "Pelapor hanya dapat mengonfirmasi selesai atau meminta tindak lanjut ulang." },
      { status: 403 }
    );
  }

  const actorName = canManage
    ? (parsed.data.actor?.trim() || session.name)
    : session.name;

  if (!(await canUseDatabase())) {
    const meta = getDemoComplaintMeta(id);
    if (!meta) {
      return NextResponse.json({ error: "Tiket pengaduan tidak ditemukan" }, { status: 404 });
    }
    if (!canManage && meta.reporterEmail !== session.email) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengonfirmasi tiket milik Anda sendiri." },
        { status: 403 }
      );
    }
    if (canManage && session.role === "PETUGAS_UNIT" && meta.unitCode !== session.unitCode) {
      return NextResponse.json(
        { error: "Petugas unit hanya berwenang mengelola tiket pada unit kerjanya sendiri." },
        { status: 403 }
      );
    }
    const demoUpdated = updateDemoComplaint(id, {
      status: parsed.data.status,
      note: parsed.data.note,
      actor: actorName,
      escalate: canManage ? Boolean(parsed.data.escalate) : false,
      category: canManage ? parsed.data.category : undefined,
      urgency: canManage ? parsed.data.urgency : undefined,
      evidenceRef: canManage ? parsed.data.evidenceRef : undefined,
    });
    if (meta.reporterEmail && meta.reporterEmail !== session.email) {
      createNotification({
        recipientEmail: meta.reporterEmail,
        title: `Pembaruan Tiket ${meta.ticketCode}`,
        message: `Status berubah menjadi ${parsed.data.status} oleh ${actorName}. ${parsed.data.note}`,
        linkHref: "/portal",
      });
    }
    if (canManage && parsed.data.escalate) {
      createNotification({
        recipientRole: "PIMPINAN",
        title: `Eskalasi Tiket ${meta.ticketCode}`,
        message: `${actorName} mengeskalasi kendala "${meta.summary}" ke tingkat prioritas tinggi.`,
        linkHref: "/complaints",
      });
    }
    return NextResponse.json({ ticket: demoUpdated });
  }

  try {
    const existing = await prisma.complaint.findUnique({
      where: { id },
      include: {
        unit: { select: { code: true } },
        updates: { select: { actor: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Tiket pengaduan tidak ditemukan" }, { status: 404 });
    }

    if (!canManage && !existing.updates.some((u) => u.actor === session.name)) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengonfirmasi tiket milik Anda sendiri." },
        { status: 403 }
      );
    }
    if (canManage && session.role === "PETUGAS_UNIT" && existing.unit.code !== session.unitCode) {
      return NextResponse.json(
        { error: "Petugas unit hanya berwenang mengelola tiket pada unit kerjanya sendiri." },
        { status: 403 }
      );
    }

    const now = new Date();
    const evidenceText = canManage ? parsed.data.evidenceRef?.trim() : undefined;
    const noteParts = [
      canManage && parsed.data.escalate ? "[ESKALASI]" : "",
      parsed.data.note.trim(),
      evidenceText ? `[Bukti Tindak Lanjut: ${evidenceText}]` : "",
    ].filter(Boolean);

    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status: parsed.data.status,
        resolvedAt: parsed.data.status === "SELESAI" ? now : null,
        ...(canManage && parsed.data.category ? { category: parsed.data.category } : {}),
        ...(canManage && parsed.data.urgency ? { urgency: parsed.data.urgency } : {}),
        ...(canManage && parsed.data.escalate ? { urgency: "TINGGI" } : {}),
        updates: {
          create: {
            status: parsed.data.status,
            note: noteParts.join(" "),
            actor: actorName,
            createdAt: now,
          },
        },
      },
      include: {
        unit: { select: { code: true, shortName: true } },
        updates: { orderBy: { createdAt: "desc" } },
      },
    });

    return NextResponse.json({ ticket: updated });
  } catch (err) {
    console.error("[PATCH /api/complaints/[id]]", err);
    return NextResponse.json({ error: "Gagal memperbarui status tiket" }, { status: 500 });
  }
}
