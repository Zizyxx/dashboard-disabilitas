import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { updateDemoComplaint } from "@/lib/data/demo-store";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["PROSES", "DITANGANI", "SELESAI"]),
  note: z.string().min(3, "Catatan minimal 3 karakter").max(500),
  actor: z.string().min(2).max(100).default("Tim Layanan Inklusif"),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  if (!(await canUseDatabase())) {
    const demoUpdated = updateDemoComplaint(id, parsed.data);
    if (!demoUpdated) {
      return NextResponse.json({ error: "Tiket pengaduan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ ticket: demoUpdated });
  }

  try {
    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tiket pengaduan tidak ditemukan" }, { status: 404 });
    }

    const now = new Date();
    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status: parsed.data.status,
        resolvedAt: parsed.data.status === "SELESAI" ? now : null,
        updates: {
          create: {
            status: parsed.data.status,
            note: parsed.data.note.trim(),
            actor: parsed.data.actor.trim(),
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
