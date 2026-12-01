import type { DashboardFilters } from "../filters";
import { analyzeInclusiveData } from "../analytics";
import type { AnalyzePayload } from "../analytics/types";
import { formatMonthShort } from "../format";
import { DISABILITY_LABELS, DISABILITY_ORDER, type DisabilityKey } from "../labels";
import { canUseDatabase, markDatabaseUnavailable, prisma } from "../prisma";
import { getDemoOverviewData, getDemoUnitsList } from "./demo-store";
import { buildAnalyzePayload } from "./insights-payload";

export async function getUnitsList() {
  if (!(await canUseDatabase())) {
    return getDemoUnitsList();
  }

  try {
    return await prisma.unit.findMany({
      orderBy: [{ type: "asc" }, { code: "asc" }],
      select: { id: true, code: true, name: true, shortName: true, type: true },
    });
  } catch {
    markDatabaseUnavailable();
    return getDemoUnitsList();
  }
}

interface OverviewRawInputs {
  students: { disabilityType: string; registeredAt: Date }[];
  buildings: {
    name: string;
    unit: { code: string; shortName: string };
    audits: { component: string; score: number }[];
  }[];
  surveysCurrent: { overall: number; submittedAt: Date }[];
  surveysPrev: { overall: number }[];
  activeComplaintsCount: number;
  prevOpenCount: number;
  recentScreenReaderCount: number;
  resolvedComplaints: { createdAt: Date; resolvedAt: Date | null }[];
  monthlyMetricsCurrent: { month: Date; serviceRequests: number; onTimeServices: number }[];
  monthlyMetricsPrev: { serviceRequests: number; onTimeServices: number }[];
  allComplaintsInPeriod: { createdAt: Date; status: string }[];
  analyzePayload: AnalyzePayload;
}

function buildOverviewResult(filters: DashboardFilters, raw: OverviewRawInputs) {
  const {
    students,
    buildings,
    surveysCurrent,
    surveysPrev,
    activeComplaintsCount,
    prevOpenCount,
    recentScreenReaderCount,
    resolvedComplaints,
    monthlyMetricsCurrent,
    monthlyMetricsPrev,
    allComplaintsInPeriod,
    analyzePayload,
  } = raw;

  const insights = analyzeInclusiveData(analyzePayload);

  const totalStudents = students.length;
  const newStudentsInPeriod = students.filter((s) => s.registeredAt >= filters.from).length;

  const latestPhysicalScores: number[] = [];
  const prevPhysicalScores: number[] = [];
  const buildingSummary: { unitCode: string; unitName: string; building: string; avgScore: number }[] = [];

  for (const b of buildings) {
    const byComp = new Map<string, number[]>();
    for (const a of b.audits) {
      if (!byComp.has(a.component)) byComp.set(a.component, []);
      byComp.get(a.component)?.push(a.score);
    }
    const latestOfB: number[] = [];
    for (const scores of byComp.values()) {
      if (scores[0] !== undefined) {
        latestPhysicalScores.push(scores[0]);
        latestOfB.push(scores[0]);
      }
      if (scores[1] !== undefined) {
        prevPhysicalScores.push(scores[1]);
      }
    }
    if (latestOfB.length > 0) {
      const avg = Math.round(latestOfB.reduce((x, y) => x + y, 0) / latestOfB.length);
      buildingSummary.push({
        unitCode: b.unit.code,
        unitName: b.unit.shortName,
        building: b.name,
        avgScore: avg,
      });
    }
  }

  const physicalAvgNow =
    latestPhysicalScores.length > 0
      ? Math.round(latestPhysicalScores.reduce((a, b) => a + b, 0) / latestPhysicalScores.length)
      : 0;
  const physicalAvgPrev =
    prevPhysicalScores.length > 0
      ? Math.round(prevPhysicalScores.reduce((a, b) => a + b, 0) / prevPhysicalScores.length)
      : physicalAvgNow;
  const physicalDelta = physicalAvgNow - physicalAvgPrev;
  const lowAccessLocations = buildingSummary.filter((b) => b.avgScore < 70).length;

  const satNow =
    surveysCurrent.length > 0
      ? Math.round(surveysCurrent.reduce((a, b) => a + b.overall, 0) / surveysCurrent.length)
      : 0;
  const satPrev =
    surveysPrev.length > 0
      ? Math.round(surveysPrev.reduce((a, b) => a + b.overall, 0) / surveysPrev.length)
      : satNow;
  const satDelta = satNow - satPrev;

  const currentCreatedCount = allComplaintsInPeriod.length;
  const complaintsDeltaPct =
    prevOpenCount > 0
      ? Math.round(((currentCreatedCount - prevOpenCount) / prevOpenCount) * 100)
      : 0;

  const sumReq = monthlyMetricsCurrent.reduce((s, m) => s + m.serviceRequests, 0);
  const sumOnTime = monthlyMetricsCurrent.reduce((s, m) => s + m.onTimeServices, 0);
  const onTimePctNow = sumReq > 0 ? Math.round((sumOnTime / sumReq) * 100) : 0;

  const prevReq = monthlyMetricsPrev.reduce((s, m) => s + m.serviceRequests, 0);
  const prevOnTime = monthlyMetricsPrev.reduce((s, m) => s + m.onTimeServices, 0);
  const onTimePctPrev = prevReq > 0 ? Math.round((prevOnTime / prevReq) * 100) : onTimePctNow;
  const onTimeDelta = onTimePctNow - onTimePctPrev;

  const responseDays = resolvedComplaints
    .filter((c) => c.resolvedAt !== null)
    .map((c) => Math.max(1, (c.resolvedAt!.getTime() - c.createdAt.getTime()) / 86400000));
  const avgResponseDays =
    responseDays.length > 0
      ? Number((responseDays.reduce((a, b) => a + b, 0) / responseDays.length).toFixed(1))
      : 3.2;

  const monthBuckets = new Map<
    string,
    {
      label: string;
      satScores: number[];
      req: number;
      onTime: number;
      compTotal: number;
      compDone: number;
    }
  >();

  for (const m of monthlyMetricsCurrent) {
    const key = `${m.month.getFullYear()}-${String(m.month.getMonth() + 1).padStart(2, "0")}`;
    if (!monthBuckets.has(key)) {
      monthBuckets.set(key, {
        label: formatMonthShort(m.month),
        satScores: [],
        req: 0,
        onTime: 0,
        compTotal: 0,
        compDone: 0,
      });
    }
    const b = monthBuckets.get(key)!;
    b.req += m.serviceRequests;
    b.onTime += m.onTimeServices;
  }

  for (const s of surveysCurrent) {
    const key = `${s.submittedAt.getFullYear()}-${String(s.submittedAt.getMonth() + 1).padStart(2, "0")}`;
    const b = monthBuckets.get(key);
    if (b) b.satScores.push(s.overall);
  }

  for (const c of allComplaintsInPeriod) {
    const key = `${c.createdAt.getFullYear()}-${String(c.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const b = monthBuckets.get(key);
    if (b) {
      b.compTotal += 1;
      if (c.status === "SELESAI") b.compDone += 1;
    }
  }

  const trendSeries = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => ({
      month: v.label,
      kepuasan:
        v.satScores.length > 0
          ? Math.round(v.satScores.reduce((x, y) => x + y, 0) / v.satScores.length)
          : satNow,
      tepatWaktu: v.req > 0 ? Math.round((v.onTime / v.req) * 100) : onTimePctNow,
      penyelesaian: v.compTotal > 0 ? Math.round((v.compDone / v.compTotal) * 100) : 85,
    }));

  const disCounts = new Map<DisabilityKey, number>();
  for (const d of DISABILITY_ORDER) disCounts.set(d, 0);
  for (const s of students) {
    const dt = s.disabilityType as DisabilityKey;
    disCounts.set(dt, (disCounts.get(dt) ?? 0) + 1);
  }
  const disabilityDistribution = DISABILITY_ORDER.map((k) => {
    const count = disCounts.get(k) ?? 0;
    const pct = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
    return { key: k, label: DISABILITY_LABELS[k], count, pct };
  });

  return {
    kpis: {
      totalStudents,
      newStudentsInPeriod,
      physicalScore: physicalAvgNow,
      physicalDelta,
      satisfactionIndex: satNow,
      satisfactionDelta: satDelta,
      activeComplaints: activeComplaintsCount,
      complaintsDeltaPct,
      onTimeRate: onTimePctNow,
      onTimeDelta,
    },
    alerts: {
      screenReaderComplaints: recentScreenReaderCount,
      lowAccessLocations,
      avgResponseDays,
    },
    trendSeries,
    buildingSummary: buildingSummary.sort((a, b) => b.avgScore - a.avgScore),
    disabilityDistribution,
    unitRisks: insights.riskScores,
    topRecommendations: insights.recommendations.slice(0, 3),
    engine: insights.engine,
  };
}

function fromDemoOverview(filters: DashboardFilters) {
  const d = getDemoOverviewData(filters);
  return buildOverviewResult(filters, {
    students: d.students,
    buildings: d.buildings.map((b) => ({
      name: b.name,
      unit: { code: b.unitCode, shortName: b.unitShortName },
      audits: b.audits,
    })),
    surveysCurrent: d.surveysCurrent,
    surveysPrev: d.surveysPrev,
    activeComplaintsCount: d.activeComplaintsCount,
    prevOpenCount: d.prevOpenCount,
    recentScreenReaderCount: d.recentScreenReaderCount,
    resolvedComplaints: d.resolvedComplaints,
    monthlyMetricsCurrent: d.monthlyMetricsCurrent,
    monthlyMetricsPrev: d.monthlyMetricsPrev,
    allComplaintsInPeriod: d.allComplaintsInPeriod,
    analyzePayload: d.analyzePayload,
  });
}

export async function getOverviewData(filters: DashboardFilters) {
  if (!(await canUseDatabase())) {
    return fromDemoOverview(filters);
  }

  try {
    const now = new Date();
    const unitWhere = filters.unit ? { unit: { code: filters.unit } } : {};
    const disWhere = filters.disability ? { disabilityType: filters.disability } : {};
    const searchWhere = filters.q
      ? {
          OR: [
            { summary: { contains: filters.q, mode: "insensitive" as const } },
            { description: { contains: filters.q, mode: "insensitive" as const } },
            { ticketCode: { contains: filters.q, mode: "insensitive" as const } },
          ],
        }
      : {};

    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      students,
      buildings,
      surveysCurrent,
      surveysPrev,
      activeComplaintsCount,
      prevOpenCount,
      recentScreenReaderCount,
      resolvedComplaints,
      monthlyMetricsCurrent,
      monthlyMetricsPrev,
      allComplaintsInPeriod,
      analyzePayload,
    ] = await Promise.all([
      prisma.student.findMany({
        where: { ...unitWhere, ...disWhere },
        select: { id: true, disabilityType: true, registeredAt: true },
      }),
      prisma.building.findMany({
        where: filters.unit ? { unit: { code: filters.unit } } : undefined,
        include: {
          unit: { select: { code: true, shortName: true, name: true } },
          audits: { orderBy: { auditedAt: "desc" } },
        },
      }),
      prisma.satisfactionSurvey.findMany({
        where: { submittedAt: { gte: filters.from, lte: filters.to }, ...unitWhere, ...disWhere },
        select: { overall: true, submittedAt: true },
      }),
      prisma.satisfactionSurvey.findMany({
        where: { submittedAt: { gte: filters.prevFrom, lte: filters.prevTo }, ...unitWhere, ...disWhere },
        select: { overall: true },
      }),
      prisma.complaint.count({
        where: { status: { not: "SELESAI" }, ...unitWhere, ...disWhere, ...searchWhere },
      }),
      prisma.complaint.count({
        where: {
          createdAt: { gte: filters.prevFrom, lte: filters.prevTo },
          ...unitWhere,
          ...disWhere,
        },
      }),
      prisma.complaint.count({
        where: {
          createdAt: { gte: thirtyDaysAgo, lte: now },
          category: "DIGITAL",
          OR: [
            { summary: { contains: "screen reader", mode: "insensitive" } },
            { description: { contains: "screen reader", mode: "insensitive" } },
            { summary: { contains: "alt text", mode: "insensitive" } },
            { description: { contains: "pembaca layar", mode: "insensitive" } },
          ],
          ...unitWhere,
        },
      }),
      prisma.complaint.findMany({
        where: {
          status: "SELESAI",
          resolvedAt: { not: null },
          createdAt: { gte: filters.from, lte: filters.to },
          ...unitWhere,
          ...disWhere,
        },
        select: { createdAt: true, resolvedAt: true },
      }),
      prisma.monthlyMetric.findMany({
        where: { month: { gte: filters.from, lte: filters.to }, ...unitWhere },
        orderBy: { month: "asc" },
      }),
      prisma.monthlyMetric.findMany({
        where: { month: { gte: filters.prevFrom, lte: filters.prevTo }, ...unitWhere },
      }),
      prisma.complaint.findMany({
        where: { createdAt: { gte: filters.from, lte: filters.to }, ...unitWhere, ...disWhere },
        select: { createdAt: true, status: true },
      }),
      buildAnalyzePayload(filters),
    ]);

    return buildOverviewResult(filters, {
      students,
      buildings,
      surveysCurrent,
      surveysPrev,
      activeComplaintsCount,
      prevOpenCount,
      recentScreenReaderCount,
      resolvedComplaints,
      monthlyMetricsCurrent,
      monthlyMetricsPrev,
      allComplaintsInPeriod,
      analyzePayload,
    });
  } catch {
    markDatabaseUnavailable();
    return fromDemoOverview(filters);
  }
}
