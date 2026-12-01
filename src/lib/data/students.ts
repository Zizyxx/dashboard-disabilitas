import type { DashboardFilters } from "../filters";
import { DISABILITY_LABELS, DISABILITY_ORDER, type DisabilityKey } from "../labels";
import { canUseDatabase, markDatabaseUnavailable, prisma } from "../prisma";
import { getDemoStudentsData } from "./demo-store";

export async function getStudentsData(filters: DashboardFilters) {
  if (!(await canUseDatabase())) {
    return getDemoStudentsData(filters);
  }

  try {
    const [units, students] = await Promise.all([
    prisma.unit.findMany({
      where: {
        type: "FAKULTAS",
        ...(filters.unit ? { code: filters.unit } : {}),
      },
      orderBy: { code: "asc" },
    }),
    prisma.student.findMany({
      where: {
        ...(filters.unit ? { unit: { code: filters.unit } } : {}),
        ...(filters.disability ? { disabilityType: filters.disability } : {}),
        ...(filters.q
          ? {
              OR: [
                { nim: { contains: filters.q, mode: "insensitive" } },
                { initials: { contains: filters.q, mode: "insensitive" } },
                { programStudi: { contains: filters.q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        unit: { select: { code: true, name: true, shortName: true } },
      },
      orderBy: [{ unit: { code: "asc" } }, { nim: "asc" }],
    }),
  ]);

  // Rekap per jenis disabilitas
  const byDisabilityMap = new Map<DisabilityKey, number>();
  for (const d of DISABILITY_ORDER) byDisabilityMap.set(d, 0);
  const assistanceCountMap = new Map<string, number>();

  for (const s of students) {
    const dt = s.disabilityType as DisabilityKey;
    byDisabilityMap.set(dt, (byDisabilityMap.get(dt) ?? 0) + 1);
    for (const a of s.assistanceTypes) {
      assistanceCountMap.set(a, (assistanceCountMap.get(a) ?? 0) + 1);
    }
  }

  const byDisability = DISABILITY_ORDER.map((key) => {
    const count = byDisabilityMap.get(key) ?? 0;
    const pct = students.length > 0 ? Math.round((count / students.length) * 100) : 0;
    return { key, label: DISABILITY_LABELS[key], count, pct };
  });

  // Rekap per fakultas
  const facultyRecap = units.map((u) => {
    const uStudents = students.filter((s) => s.unit.code === u.code);
    const counts: Record<DisabilityKey, number> = {
      TUNANETRA: 0,
      TUNARUNGU: 0,
      DAKSA: 0,
      NEURODIVERGEN: 0,
      LAINNYA: 0,
    };
    let needAssist = 0;
    for (const st of uStudents) {
      counts[st.disabilityType as DisabilityKey] += 1;
      if (st.needsAssistance) needAssist += 1;
    }
    return {
      unitCode: u.code,
      unitName: u.shortName,
      fullName: u.name,
      total: uStudents.length,
      ...counts,
      needsAssistance: needAssist,
    };
  });

  const assistanceSummary = Array.from(assistanceCountMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const rows = students.map((s) => ({
    id: s.id,
    nim: s.nim,
    initials: s.initials,
    gender: s.gender,
    unitCode: s.unit.code,
    unitName: s.unit.shortName,
    programStudi: s.programStudi,
    cohortYear: s.cohortYear,
    disabilityType: s.disabilityType as DisabilityKey,
    disabilityLabel: DISABILITY_LABELS[s.disabilityType as DisabilityKey],
    needsAssistance: s.needsAssistance,
    assistanceTypes: s.assistanceTypes,
    registeredAt: s.registeredAt.toISOString(),
  }));

    return {
      totalStudents: students.length,
      totalNeedsAssistance: students.filter((s) => s.needsAssistance).length,
      byDisability,
      facultyRecap,
      assistanceSummary,
      rows,
    };
  } catch {
    markDatabaseUnavailable();
    return getDemoStudentsData(filters);
  }
}
