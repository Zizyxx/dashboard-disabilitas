import type { DashboardFilters } from "../filters";
import {
  FACILITY_COMPONENT_LABELS,
  FACILITY_COMPONENT_ORDER,
  type FacilityComponentKey,
} from "../labels";
import { canUseDatabase, markDatabaseUnavailable, prisma } from "../prisma";
import {
  getDemoDigitalAuditData,
  getDemoPhysicalAuditData,
  type AuditValidationStatus,
} from "./demo-store";

export async function getPhysicalAuditData(filters: DashboardFilters) {
  if (!(await canUseDatabase())) {
    return getDemoPhysicalAuditData(filters);
  }

  try {
    const buildings = await prisma.building.findMany({
    where: {
      ...(filters.unit ? { unit: { code: filters.unit } } : {}),
      ...(filters.q
        ? {
            OR: [
              { name: { contains: filters.q, mode: "insensitive" } },
              { unit: { name: { contains: filters.q, mode: "insensitive" } } },
              {
                audits: {
                  some: {
                    OR: [
                      { finding: { contains: filters.q, mode: "insensitive" } },
                      { recommendation: { contains: filters.q, mode: "insensitive" } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      unit: { select: { code: true, name: true, shortName: true } },
      audits: { orderBy: { auditedAt: "desc" } },
    },
    orderBy: { name: "asc" },
  });

  const componentTotals = new Map<FacilityComponentKey, { sum: number; prevSum: number; count: number }>();
  for (const c of FACILITY_COMPONENT_ORDER) {
    componentTotals.set(c, { sum: 0, prevSum: 0, count: 0 });
  }

  const matrix: {
    building: string;
    unitCode: string;
    unitName: string;
    average: number;
    prevAverage: number;
    scores: Record<FacilityComponentKey, number>;
  }[] = [];

  const priorityFixes: {
    id: string;
    building: string;
    unitCode: string;
    unitName: string;
    component: FacilityComponentKey;
    componentLabel: string;
    score: number;
    prevScore: number;
    finding: string;
    recommendation: string;
    auditedAt: string;
    validationStatus: AuditValidationStatus;
    evidenceRef?: string;
    validationNote?: string;
  }[] = [];

  for (const b of buildings) {
    const grouped = new Map<FacilityComponentKey, typeof b.audits>();
    for (const a of b.audits) {
      const comp = a.component as FacilityComponentKey;
      if (!grouped.has(comp)) grouped.set(comp, []);
      grouped.get(comp)?.push(a);
    }

    const rowScores: Record<FacilityComponentKey, number> = {
      RAMP: 0,
      LIFT: 0,
      TOILET: 0,
      GUIDING_BLOCK: 0,
      RUANG_LAYANAN: 0,
    };
    let latestSum = 0;
    let prevSum = 0;
    let compCount = 0;

    for (const comp of FACILITY_COMPONENT_ORDER) {
      const list = grouped.get(comp) ?? [];
      const latest = list[0];
      const prev = list[1];
      if (!latest) continue;

      rowScores[comp] = latest.score;
      latestSum += latest.score;
      prevSum += prev ? prev.score : latest.score;
      compCount += 1;

      const agg = componentTotals.get(comp)!;
      agg.sum += latest.score;
      agg.prevSum += prev ? prev.score : latest.score;
      agg.count += 1;

      priorityFixes.push({
        id: latest.id,
        building: b.name,
        unitCode: b.unit.code,
        unitName: b.unit.shortName,
        component: comp,
        componentLabel: FACILITY_COMPONENT_LABELS[comp],
        score: latest.score,
        prevScore: prev ? prev.score : latest.score,
        finding: latest.finding,
        recommendation: latest.recommendation,
        auditedAt: latest.auditedAt.toISOString(),
        validationStatus: "TERVALIDASI",
        evidenceRef: undefined,
        validationNote: undefined,
      });
    }

    if (compCount > 0) {
      matrix.push({
        building: b.name,
        unitCode: b.unit.code,
        unitName: b.unit.shortName,
        average: Math.round(latestSum / compCount),
        prevAverage: Math.round(prevSum / compCount),
        scores: rowScores,
      });
    }
  }

  const componentSummary = FACILITY_COMPONENT_ORDER.map((comp) => {
    const agg = componentTotals.get(comp)!;
    const avg = agg.count > 0 ? Math.round(agg.sum / agg.count) : 0;
    const prevAvg = agg.count > 0 ? Math.round(agg.prevSum / agg.count) : 0;
    return {
      component: comp,
      label: FACILITY_COMPONENT_LABELS[comp],
      score: avg,
      prevScore: prevAvg,
      delta: avg - prevAvg,
    };
  });

  const overallScore =
    componentSummary.length > 0
      ? Math.round(componentSummary.reduce((s, c) => s + c.score, 0) / componentSummary.length)
      : 0;

    return {
      overallScore,
      componentSummary,
      matrix: matrix.sort((a, b) => a.average - b.average),
      priorityFixes: priorityFixes.filter((p) => p.score < 75).sort((a, b) => a.score - b.score),
      allItems: priorityFixes.sort((a, b) => a.score - b.score),
    };
  } catch {
    markDatabaseUnavailable();
    return getDemoPhysicalAuditData(filters);
  }
}

export async function getDigitalAuditData(filters: DashboardFilters) {
  if (!(await canUseDatabase())) {
    return getDemoDigitalAuditData(filters);
  }

  try {
    const systems = await prisma.digitalSystem.findMany({
    where: {
      ...(filters.unit ? { unit: { code: filters.unit } } : {}),
      ...(filters.q
        ? {
            OR: [
              { name: { contains: filters.q, mode: "insensitive" } },
              { category: { contains: filters.q, mode: "insensitive" } },
              {
                audits: {
                  some: { findings: { contains: filters.q, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      unit: { select: { code: true, shortName: true } },
      audits: { orderBy: { auditedAt: "desc" } },
    },
    orderBy: { name: "asc" },
  });

  const rows = systems
    .map((s) => {
      const latest = s.audits[0];
      const prev = s.audits[1];
      if (!latest) return null;
      return {
        id: s.id,
        auditId: latest.id,
        name: s.name,
        url: s.url,
        category: s.category,
        unitCode: s.unit?.code ?? "PUSAT",
        unitName: s.unit?.shortName ?? "Universitas",
        screenReader: latest.screenReader,
        keyboard: latest.keyboard,
        headingStructure: latest.headingStructure,
        altText: latest.altText,
        colorContrast: latest.colorContrast,
        overall: latest.overall,
        prevOverall: prev ? prev.overall : latest.overall,
        delta: prev ? latest.overall - prev.overall : 0,
        findings: latest.findings,
        auditor: latest.auditor,
        auditedAt: latest.auditedAt.toISOString(),
        validationStatus: "TERVALIDASI" as AuditValidationStatus,
        evidenceRef: undefined as string | undefined,
        validationNote: undefined as string | undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.overall - b.overall);

  const avgOverall =
    rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.overall, 0) / rows.length) : 0;

    return {
      avgOverall,
      rows,
      keyFindings: rows.map((r) => ({
        system: r.name,
        overall: r.overall,
        findings: r.findings,
        tone: r.overall >= 85 ? ("success" as const) : r.overall >= 70 ? ("warning" as const) : ("danger" as const),
      })),
    };
  } catch {
    markDatabaseUnavailable();
    return getDemoDigitalAuditData(filters);
  }
}
