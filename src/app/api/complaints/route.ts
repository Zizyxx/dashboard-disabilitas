import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { classifyComplaint } from "@/lib/analytics";
import { hasPermission } from "@/lib/auth/rbac";
import { requireApiAuth } from "@/lib/auth/server";
import {
  getComplaintsAndSatisfactionData,
  getComplaintsByReporter,
} from "@/lib/data/complaints";
import { createDemoComplaint } from "@/lib/data/demo-store";
import { createNotification } from "@/lib/data/portal-store";
import { parseFilters } from "@/lib/filters";
import { canUseDatabase, prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const createComplaintSchema = z.object({
  summary: z.string().min(5, "Ringkasan minimal 5 karakter").max(200),
  description: z.string().min(10, "Deskripsi minimal 10 karakter").max(2000),
  unitCode: z.string().min(1, "Unit wajib dipilih").max(20),
  category: z.enum(["DIGITAL", "FISIK", "AKADEMIK", "KOMUNIKASI", "TATA_KELOLA"]).optional(),
  urgency: z.enum(["TINGGI", "SEDANG", "RENDAH"]).optional(),
  disabilityType: z
    .enum(["TUNANETRA", "TUNARUNGU", "DAKSA", "NEURODIVERGEN", "LAINNYA"])
    .nullable()
    .optional(),
  channel: z.string().min(2).max(60).default("Portal Web"),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { session } = auth;
  if (hasPermission(session.role, "complaints:view")) {
    const filters = parseFilters(req.nextUrl.searchParams);
    const data = await getComplaintsAndSatisfactionData(filters);
    return NextResponse.json({
      statusCounts: data.statusCounts,
      totalTickets: data.totalTickets,
      tickets: data.tickets,
    });
  }

  if (!hasPermission(session.role, "portal:access")) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const tickets = await getComplaintsByReporter(session.email, session.name);
  return NextResponse.json({
    totalTickets: tickets.length,
    tickets,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, "complaint:create");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`complaints-post:${ip}`, 30, 60_000);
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

  const parsed = createComplaintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data pengaduan tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (!(await canUseDatabase())) {
    const demoRes = createDemoComplaint({
      ...input,
      reporterEmail: auth.session.email,
      actorName: auth.session.name,
    });
    if (!demoRes) {
      return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
    }
    createNotification({
      recipientRole: "PENGELOLA",
      title: `Pengaduan Baru (${demoRes.ticket.ticketCode})`,
      message: `${auth.session.name} melaporkan "${demoRes.ticket.summary}" untuk unit ${demoRes.ticket.unitCode}.`,
      linkHref: "/complaints",
    });
    return NextResponse.json(demoRes, { status: 201 });
  }

  try {
    const unit = await prisma.unit.findUnique({ where: { code: input.unitCode } });
    if (!unit) {
      return NextResponse.json({ error: "Unit/Fakultas tidak ditemukan" }, { status: 404 });
    }

    const ai = classifyComplaint(`${input.summary}. ${input.description}`, 0);

    const latest = await prisma.complaint.findFirst({
      orderBy: { ticketCode: "desc" },
      select: { ticketCode: true },
    });
    const lastNum = latest?.ticketCode.match(/\d+/)?.[0];
    const nextNum = (lastNum ? parseInt(lastNum, 10) : 1021) + 1;
    const ticketCode = `PGD-${String(nextNum).padStart(4, "0")}`;

    const now = new Date();
    const created = await prisma.complaint.create({
      data: {
        ticketCode,
        summary: input.summary.trim(),
        description: input.description.trim(),
        category: input.category ?? ai.category,
        urgency: input.urgency ?? ai.urgency,
        status: "PROSES",
        channel: input.channel,
        disabilityType: input.disabilityType ?? null,
        unitId: unit.id,
        createdAt: now,
        aiCategory: ai.category,
        aiUrgency: ai.urgency,
        aiConfidence: ai.confidence,
        updates: {
          create: {
            status: "PROSES",
            note: `Tiket dibuat melalui ${input.channel}. Klasifikasi AI: ${ai.category} (${Math.round(ai.confidence * 100)}%).`,
            actor: auth.session.name,
            createdAt: now,
          },
        },
      },
      include: {
        unit: { select: { code: true, shortName: true } },
        updates: true,
      },
    });

    return NextResponse.json({ ticket: created, aiSuggestion: ai }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/complaints]", err);
    return NextResponse.json({ error: "Gagal menyimpan pengaduan" }, { status: 500 });
  }
}
