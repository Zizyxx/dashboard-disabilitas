import type { DashboardFilters } from "../filters";
import type { DisabilityKey } from "../labels";
import type { AnalyzePayload, DigitalAuditInput, PhysicalAuditInput } from "../analytics/types";
import { canUseDatabase, markDatabaseUnavailable, prisma } from "../prisma";
import { buildDemoAnalyzePayload } from "./demo-store";

export async function buildAnalyzePayload(filters: DashboardFilters): Promise<AnalyzePayload> {
  if (!(await canUseDatabase())) {
    return buildDemoAnalyzePayload(filters);
  }

  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
    const complaintFrom = filters.from < sixMonthsAgo ? filters.from : sixMonthsAgo;

    const [units, students, buildings, systems, complaints, surveys] = await Promise.all([
      prisma.unit.findMany({
        where: filters.unit ? { code: filters.unit } : undefined,
        orderBy: { code: "asc" },
      }),
      prisma.student.findMany({
        where: {
          ...(filters.unit ? { unit: { code: filters.unit } } : {}),
          ...(filters.disability ? { disabilityType: filters.disability } : {}),
        },
        select: { unitId: true, disabilityType: true },
      }),
      prisma.building.findMany({
        where: filters.unit ? { unit: { code: filters.unit } } : undefined,
        include: {
          unit: { select: { code: true } },
          audits: { orderBy: { auditedAt: "desc" } },
        },
      }),
      prisma.digitalSystem.findMany({
        where: filters.unit ? { unit: { code: filters.unit } } : undefined,
        include: {
          unit: { select: { code: true } },
          audits: { orderBy: { auditedAt: "desc" } },
        },
      }),
      prisma.complaint.findMany({
        where: {
          createdAt: { gte: complaintFrom, lte: filters.to },
          ...(filters.unit ? { unit: { code: filters.unit } } : {}),
          ...(filters.disability ? { disabilityType: filters.disability } : {}),
          ...(filters.q
            ? {
                OR: [
                  { summary: { contains: filters.q, mode: "insensitive" } },
                  { description: { contains: filters.q, mode: "insensitive" } },
                  { ticketCode: { contains: filters.q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: { unit: { select: { code: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.satisfactionSurvey.findMany({
        where: {
          submittedAt: { gte: filters.from, lte: filters.to },
          ...(filters.unit ? { unit: { code: filters.unit } } : {}),
          ...(filters.disability ? { disabilityType: filters.disability } : {}),
        },
        include: { unit: { select: { code: true } } },
      }),
    ]);

    const countsByUnit = new Map<string, { total: number; byType: Record<DisabilityKey, number> }>();
    for (const u of units) {
      countsByUnit.set(u.id, {
        total: 0,
        byType: {
          TUNANETRA: 0,
          TUNARUNGU: 0,
          DAKSA: 0,
          NEURODIVERGEN: 0,
          LAINNYA: 0,
        },
      });
    }
    for (const st of students) {
      const bucket = countsByUnit.get(st.unitId);
      if (bucket) {
        bucket.total += 1;
        const dt = st.disabilityType as DisabilityKey;
        bucket.byType[dt] = (bucket.byType[dt] ?? 0) + 1;
      }
    }

    const physicalAudits: PhysicalAuditInput[] = [];
    for (const b of buildings) {
      const seen = new Set<string>();
      for (const a of b.audits) {
        if (seen.has(a.component)) continue;
        seen.add(a.component);
        physicalAudits.push({
          unitCode: b.unit.code,
          building: b.name,
          component: a.component,
          score: a.score,
          finding: a.finding,
          auditedAt: a.auditedAt.toISOString(),
        });
      }
    }

    const digitalAudits: DigitalAuditInput[] = [];
    for (const s of systems) {
      const latest = s.audits[0];
      if (!latest) continue;
      digitalAudits.push({
        system: s.name,
        category: s.category,
        unitCode: s.unit?.code ?? null,
        screenReader: latest.screenReader,
        keyboard: latest.keyboard,
        headingStructure: latest.headingStructure,
        altText: latest.altText,
        colorContrast: latest.colorContrast,
        overall: latest.overall,
        findings: latest.findings,
        auditedAt: latest.auditedAt.toISOString(),
      });
    }

    return {
      referenceDate: now.toISOString(),
      units: units.map((u) => {
        const c = countsByUnit.get(u.id);
        return {
          code: u.code,
          name: u.name,
          shortName: u.shortName,
          type: u.type,
          studentCount: c?.total ?? 0,
          disabilityCounts: c?.byType ?? {
            TUNANETRA: 0,
            TUNARUNGU: 0,
            DAKSA: 0,
            NEURODIVERGEN: 0,
            LAINNYA: 0,
          },
        };
      }),
      complaints: complaints.map((c) => ({
        ticketCode: c.ticketCode,
        summary: c.summary,
        description: c.description,
        category: c.category,
        urgency: c.urgency,
        status: c.status,
        unitCode: c.unit.code,
        disabilityType: c.disabilityType,
        createdAt: c.createdAt.toISOString(),
        resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      })),
      physicalAudits,
      digitalAudits,
      surveys: surveys.map((s) => ({
        unitCode: s.unit.code,
        fisik: s.fisik,
        digital: s.digital,
        petugas: s.petugas,
        akademik: s.akademik,
        overall: s.overall,
        submittedAt: s.submittedAt.toISOString(),
      })),
    };
  } catch {
    markDatabaseUnavailable();
    return buildDemoAnalyzePayload(filters);
  }
}
