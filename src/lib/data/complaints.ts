import type { DashboardFilters } from "../filters";
import { formatAgeDays, formatMonthShort } from "../format";
import {
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINT_STATUS_LABELS,
  DISABILITY_LABELS,
  URGENCY_LABELS,
  type ComplaintCategoryKey,
  type ComplaintStatusKey,
  type DisabilityKey,
  type UrgencyKey,
} from "../labels";
import { canUseDatabase, markDatabaseUnavailable, prisma } from "../prisma";
import {
  getDemoComplaintsAndSatisfactionData,
  getDemoComplaintsByReporter,
} from "./demo-store";

export async function getComplaintsAndSatisfactionData(filters: DashboardFilters) {
  if (!(await canUseDatabase())) {
    return getDemoComplaintsAndSatisfactionData(filters);
  }

  try {
    const now = new Date();
  const unitWhere = filters.unit ? { unit: { code: filters.unit } } : {};
  const disWhere = filters.disability ? { disabilityType: filters.disability } : {};
  const searchWhere = filters.q
    ? {
        OR: [
          { ticketCode: { contains: filters.q, mode: "insensitive" as const } },
          { summary: { contains: filters.q, mode: "insensitive" as const } },
          { description: { contains: filters.q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [complaints, surveys] = await Promise.all([
    prisma.complaint.findMany({
      where: {
        createdAt: { gte: filters.from, lte: filters.to },
        ...unitWhere,
        ...disWhere,
        ...searchWhere,
      },
      include: {
        unit: { select: { code: true, shortName: true } },
        updates: { orderBy: { createdAt: "desc" } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.satisfactionSurvey.findMany({
      where: {
        submittedAt: { gte: filters.from, lte: filters.to },
        ...unitWhere,
        ...disWhere,
      },
      include: {
        unit: { select: { code: true, shortName: true } },
      },
      orderBy: { submittedAt: "desc" },
    }),
  ]);

  const statusCounts = {
    PROSES: 0,
    DITANGANI: 0,
    SELESAI: 0,
  };
  for (const c of complaints) {
    statusCounts[c.status as ComplaintStatusKey] += 1;
  }

  const tickets = complaints.map((c) => ({
    id: c.id,
    ticketCode: c.ticketCode,
    summary: c.summary,
    description: c.description,
    category: c.category as ComplaintCategoryKey,
    categoryLabel: COMPLAINT_CATEGORY_LABELS[c.category as ComplaintCategoryKey],
    urgency: c.urgency as UrgencyKey,
    urgencyLabel: URGENCY_LABELS[c.urgency as UrgencyKey],
    status: c.status as ComplaintStatusKey,
    statusLabel: COMPLAINT_STATUS_LABELS[c.status as ComplaintStatusKey],
    channel: c.channel,
    unitCode: c.unit.code,
    unitName: c.unit.shortName,
    disabilityType: c.disabilityType as DisabilityKey | null,
    disabilityLabel: c.disabilityType
      ? DISABILITY_LABELS[c.disabilityType as DisabilityKey]
      : "Umum",
    ageDays:
      c.status === "SELESAI" && c.resolvedAt
        ? Math.max(1, Math.round((c.resolvedAt.getTime() - c.createdAt.getTime()) / 86400000))
        : formatAgeDays(c.createdAt, now),
    aiCategory: c.aiCategory as ComplaintCategoryKey | null,
    aiUrgency: c.aiUrgency as UrgencyKey | null,
    aiConfidence: c.aiConfidence,
    createdAt: c.createdAt.toISOString(),
    resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
    updates: c.updates.map((u) => ({
      id: u.id,
      status: u.status as ComplaintStatusKey,
      note: u.note,
      actor: u.actor,
      createdAt: u.createdAt.toISOString(),
    })),
  }));

  // Survei kepuasan
  const n = surveys.length;
  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  const satisfactionOverall = avg(surveys.map((s) => s.overall));
  const aspects = [
    { key: "fisik", label: "Fasilitas Fisik", score: avg(surveys.map((s) => s.fisik)) },
    { key: "digital", label: "Layanan Digital", score: avg(surveys.map((s) => s.digital)) },
    { key: "petugas", label: "Respons Petugas", score: avg(surveys.map((s) => s.petugas)) },
    { key: "akademik", label: "Dukungan Akademik", score: avg(surveys.map((s) => s.akademik)) },
  ];

  // Tren kepuasan bulanan
  const monthMap = new Map<string, { label: string; scores: number[] }>();
  for (const s of surveys) {
    const k = `${s.submittedAt.getFullYear()}-${String(s.submittedAt.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap.has(k)) {
      monthMap.set(k, { label: formatMonthShort(s.submittedAt), scores: [] });
    }
    monthMap.get(k)?.scores.push(s.overall);
  }
  const satisfactionTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => ({
      month: v.label,
      indeks: avg(v.scores),
      responden: v.scores.length,
    }));

  const recentComments = surveys
    .filter((s) => s.comment && s.comment.trim().length > 0)
    .slice(0, 8)
    .map((s) => ({
      id: s.id,
      unitName: s.unit.shortName,
      disabilityLabel: DISABILITY_LABELS[s.disabilityType as DisabilityKey],
      overall: s.overall,
      comment: s.comment!,
      submittedAt: s.submittedAt.toISOString(),
    }));

    return {
      statusCounts,
      totalTickets: tickets.length,
      tickets,
      satisfaction: {
        respondentCount: n,
        overall: satisfactionOverall,
        aspects,
        trend: satisfactionTrend,
        comments: recentComments,
      },
    };
  } catch {
    markDatabaseUnavailable();
    return getDemoComplaintsAndSatisfactionData(filters);
  }
}

export async function getComplaintsByReporter(
  reporterEmail: string,
  actorName: string
) {
  if (!(await canUseDatabase())) {
    return getDemoComplaintsByReporter(reporterEmail);
  }

  try {
    const now = new Date();
    const rows = await prisma.complaint.findMany({
      where: {
        updates: { some: { actor: actorName } },
      },
      include: {
        unit: { select: { code: true, shortName: true } },
        updates: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    return rows.map((c) => ({
      id: c.id,
      ticketCode: c.ticketCode,
      summary: c.summary,
      description: c.description,
      category: c.category as ComplaintCategoryKey,
      categoryLabel: COMPLAINT_CATEGORY_LABELS[c.category as ComplaintCategoryKey],
      urgency: c.urgency as UrgencyKey,
      urgencyLabel: URGENCY_LABELS[c.urgency as UrgencyKey],
      status: c.status as ComplaintStatusKey,
      statusLabel: COMPLAINT_STATUS_LABELS[c.status as ComplaintStatusKey],
      channel: c.channel,
      unitCode: c.unit.code,
      unitName: c.unit.shortName,
      disabilityType: c.disabilityType as DisabilityKey | null,
      disabilityLabel: c.disabilityType
        ? DISABILITY_LABELS[c.disabilityType as DisabilityKey]
        : "Umum",
      ageDays:
        c.status === "SELESAI" && c.resolvedAt
          ? Math.max(
              1,
              Math.round(
                (c.resolvedAt.getTime() - c.createdAt.getTime()) / 86400000
              )
            )
          : formatAgeDays(c.createdAt, now),
      aiCategory: c.aiCategory as ComplaintCategoryKey | null,
      aiUrgency: c.aiUrgency as UrgencyKey | null,
      aiConfidence: c.aiConfidence,
      createdAt: c.createdAt.toISOString(),
      resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      updates: c.updates.map((u) => ({
        id: u.id,
        status: u.status as ComplaintStatusKey,
        note: u.note,
        actor: u.actor,
        createdAt: u.createdAt.toISOString(),
      })),
    }));
  } catch {
    markDatabaseUnavailable();
    return getDemoComplaintsByReporter(reporterEmail);
  }
}
