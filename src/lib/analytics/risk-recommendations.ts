import type {
  AnalyzePayload,
  CategoryTrend,
  ExplainableRecommendation,
  MethodologyInfo,
  RiskLevel,
  UnitRiskScore,
} from "./types";
import { FACILITY_COMPONENT_LABELS } from "../labels";

export const RISK_METHODOLOGY: MethodologyInfo = {
  weights: {
    density: 0.25,
    aging: 0.15,
    physicalGap: 0.2,
    digitalGap: 0.2,
    satisfactionGap: 0.2,
  },
  thresholds: {
    riskHigh: 45,
    riskMedium: 30,
    auditScoreMinimum: 70,
    satisfactionMinimum: 80,
    openAgeDaysMax: 7,
    trendRisingPct: 15,
  },
  formulaText:
    "Skor Risiko = 0,25 × Kepadatan Pengaduan + 0,15 × Usia Pengaduan Aktif + 0,20 × Celah Audit Fisik + 0,20 × Celah Audit Digital + 0,20 × Celah Kepuasan (skala 0–100; Tinggi >= 45, Sedang >= 30, Rendah < 30).",
  dataSources: [
    "Tiket pengaduan aktif & riwayat penyelesaian",
    "Skor audit aksesibilitas fasilitas fisik per gedung",
    "Skor audit aksesibilitas sistem/layanan digital",
    "Survei indeks kepuasan mahasiswa penyandang disabilitas",
  ],
  limitations: [
    "Data awal menggunakan data simulasi penelitian yang terstruktur dan dipseudonimkan.",
    "Unit yang tidak memiliki sistem digital atau audit fisik khusus menggunakan rata-rata institusi sebagai baseline pembanding.",
    "Klasifikasi otomatis pengaduan menggunakan skoring leksikon domain berbobot beserta aturan deteksi urgensi dengan koreksi manual oleh operator.",
  ],
};

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 45) return "Tinggi";
  if (score >= 30) return "Sedang";
  return "Rendah";
}

export function computeRiskScores(payload: AnalyzePayload): UnitRiskScore[] {
  const refDate = new Date(payload.referenceDate);

  const activeComplaints = payload.complaints.filter((c) => c.status !== "SELESAI");
  const activeCountByUnit = new Map<string, number>();
  const activeAgesByUnit = new Map<string, number[]>();

  for (const u of payload.units) {
    activeCountByUnit.set(u.code, 0);
    activeAgesByUnit.set(u.code, []);
  }

  for (const c of activeComplaints) {
    activeCountByUnit.set(c.unitCode, (activeCountByUnit.get(c.unitCode) ?? 0) + 1);
    const created = new Date(c.createdAt);
    const ageDays = Math.max(1, (refDate.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
    const arr = activeAgesByUnit.get(c.unitCode);
    if (arr) arr.push(ageDays);
  }

  const maxActive = Math.max(1, ...Array.from(activeCountByUnit.values()));

  const instPhysicalAvg = avg(payload.physicalAudits.map((a) => a.score)) ?? 75;
  const instDigitalAvg = avg(payload.digitalAudits.map((a) => a.overall)) ?? 75;
  const instSurveyAvg = avg(payload.surveys.map((s) => s.overall)) ?? 82;

  const scores: UnitRiskScore[] = payload.units.map((u) => {
    const activeTickets = activeCountByUnit.get(u.code) ?? 0;
    const ages = activeAgesByUnit.get(u.code) ?? [];
    const avgActiveAgeDays = ages.length > 0 ? Number((avg(ages) ?? 0).toFixed(1)) : 0;

    const unitPhysical = payload.physicalAudits
      .filter((a) => a.unitCode === u.code)
      .map((a) => a.score);
    const physicalAvg = Number((avg(unitPhysical) ?? instPhysicalAvg).toFixed(1));

    const unitDigital = payload.digitalAudits
      .filter((a) => a.unitCode === u.code)
      .map((a) => a.overall);
    const digitalAvg = Number((avg(unitDigital) ?? instDigitalAvg).toFixed(1));

    const unitSurveys = payload.surveys
      .filter((s) => s.unitCode === u.code)
      .map((s) => s.overall);
    const satisfactionAvg = Number((avg(unitSurveys) ?? instSurveyAvg).toFixed(1));

    const density = Math.min(100, Number(((activeTickets / maxActive) * 100).toFixed(1)));
    const aging = Math.min(100, Number(((avgActiveAgeDays / 14) * 100).toFixed(1)));
    const physicalGap = Math.max(0, Number((100 - physicalAvg).toFixed(1)));
    const digitalGap = Math.max(0, Number((100 - digitalAvg).toFixed(1)));
    const satisfactionGap = Math.max(0, Number((100 - satisfactionAvg).toFixed(1)));

    const total = Number(
      (
        0.25 * density +
        0.15 * aging +
        0.2 * physicalGap +
        0.2 * digitalGap +
        0.2 * satisfactionGap
      ).toFixed(1)
    );

    const driverCandidates = [
      { label: `Kepadatan tiket aktif (${activeTickets} tiket)`, val: 0.25 * density },
      { label: `Usia tiket aktif (${avgActiveAgeDays} hari)`, val: 0.15 * aging },
      { label: `Celah audit fisik (skor ${physicalAvg})`, val: 0.2 * physicalGap },
      { label: `Celah audit digital (skor ${digitalAvg})`, val: 0.2 * digitalGap },
      { label: `Celah kepuasan layanan (indeks ${satisfactionAvg})`, val: 0.2 * satisfactionGap },
    ].sort((a, b) => b.val - a.val);

    return {
      unitCode: u.code,
      unitName: u.name,
      shortName: u.shortName,
      score: total,
      level: riskLevelFromScore(total),
      topDriver: driverCandidates[0].label,
      components: {
        density,
        aging,
        physicalGap,
        digitalGap,
        satisfactionGap,
      },
      rawMetrics: {
        activeTickets,
        avgActiveAgeDays,
        physicalAvg,
        digitalAvg,
        satisfactionAvg,
      },
    };
  });

  return scores.sort((a, b) => b.score - a.score);
}

export function computeRecommendations(
  payload: AnalyzePayload,
  trends: CategoryTrend[]
): ExplainableRecommendation[] {
  const recs: ExplainableRecommendation[] = [];
  const totalStudents = Math.max(
    1,
    payload.units.reduce((s, u) => s + u.studentCount, 0)
  );
  const unitMap = new Map(payload.units.map((u) => [u.code, u]));
  const totalTunanetra = payload.units.reduce(
    (s, u) => s + (u.disabilityCounts.TUNANETRA ?? 0),
    0
  );
  const totalTunarungu = payload.units.reduce(
    (s, u) => s + (u.disabilityCounts.TUNARUNGU ?? 0),
    0
  );
  const totalDaksa = payload.units.reduce(
    (s, u) => s + (u.disabilityCounts.DAKSA ?? 0),
    0
  );

  // 1. Audit digital di bawah 70
  for (const da of payload.digitalAudits) {
    const lowCriteria: { name: string; score: number }[] = [];
    if (da.screenReader < 70) lowCriteria.push({ name: "Screen Reader", score: da.screenReader });
    if (da.keyboard < 70) lowCriteria.push({ name: "Navigasi Keyboard", score: da.keyboard });
    if (da.headingStructure < 70)
      lowCriteria.push({ name: "Struktur Heading", score: da.headingStructure });
    if (da.altText < 70) lowCriteria.push({ name: "Alt Text", score: da.altText });
    if (da.colorContrast < 70) lowCriteria.push({ name: "Kontras Warna", score: da.colorContrast });

    if (da.overall < 70 || lowCriteria.length > 0) {
      const worst =
        lowCriteria.sort((a, b) => a.score - b.score)[0] ?? {
          name: "Skor Keseluruhan",
          score: da.overall,
        };
      const unitObj = da.unitCode ? unitMap.get(da.unitCode) : undefined;
      const affected = unitObj ? unitObj.studentCount : Math.max(totalTunanetra, 28);
      const severity = Math.min(100, ((70 - Math.min(69, worst.score)) / 40) * 100);
      const impact = Math.min(100, (affected / totalStudents) * 100);
      const priorityScore = Math.round(severity * 0.6 + impact * 0.4 + 25);

      recs.push({
        id: `dig-${da.system.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        title: `Audit & Perbaikan Aksesibilitas ${da.system}`,
        unitCode: unitObj?.code,
        unitName: unitObj?.shortName ?? "Lintas Unit",
        action: `Prioritaskan perbaikan ${worst.name} dan kompatibilitas pembaca layar pada ${da.system} sesuai temuan: "${da.findings}".`,
        priorityScore: Math.min(99, priorityScore),
        priorityLevel: priorityScore >= 70 ? "Tinggi" : priorityScore >= 45 ? "Sedang" : "Rendah",
        dimension: "Aksesibilitas Digital",
        affectedStudents: affected,
        evidence: [
          {
            metric: `Skor ${worst.name} (${da.system})`,
            value: `${worst.score}/100`,
            threshold: ">= 70/100",
            source: "Audit Digital",
          },
          {
            metric: `Skor keseluruhan ${da.system}`,
            value: `${da.overall}/100`,
            threshold: ">= 70/100",
            source: "Audit Digital",
          },
        ],
      });
    }
  }

  // 2. Audit fisik per unit < 70 (kelompokkan per gedung agar tidak repetitif)
  const buildingLow = new Map<
    string,
    { unitCode: string; building: string; items: { component: string; score: number; finding: string }[] }
  >();
  for (const pa of payload.physicalAudits) {
    if (pa.score < 70) {
      const key = `${pa.unitCode}::${pa.building}`;
      if (!buildingLow.has(key)) {
        buildingLow.set(key, { unitCode: pa.unitCode, building: pa.building, items: [] });
      }
      buildingLow.get(key)?.items.push({
        component: FACILITY_COMPONENT_LABELS[pa.component],
        score: pa.score,
        finding: pa.finding,
      });
    }
  }

  for (const entry of buildingLow.values()) {
    const sorted = entry.items.sort((a, b) => a.score - b.score);
    const worst = sorted[0];
    const u = unitMap.get(entry.unitCode);
    const affected = u ? u.studentCount : Math.max(totalDaksa, 20);
    const severity = Math.min(100, ((70 - worst.score) / 40) * 100);
    const impact = Math.min(100, (affected / totalStudents) * 100);
    const priorityScore = Math.round(severity * 0.6 + impact * 0.4 + 22);

    recs.push({
      id: `phy-${entry.unitCode}-${entry.building}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: `Perbaikan Fasilitas Fisik ${entry.building}`,
      unitCode: entry.unitCode,
      unitName: u?.shortName ?? entry.unitCode,
      action: `Lakukan perbaikan segera pada komponen ${sorted
        .slice(0, 3)
        .map((i) => `${i.component} (${i.score}%)`)
        .join(", ")}. Temuan utama: "${worst.finding}".`,
      priorityScore: Math.min(98, priorityScore),
      priorityLevel: priorityScore >= 70 ? "Tinggi" : priorityScore >= 45 ? "Sedang" : "Rendah",
      dimension: "Aksesibilitas Fisik",
      affectedStudents: affected,
      evidence: sorted.slice(0, 3).map((i) => ({
        metric: `${i.component} (${entry.building})`,
        value: `${i.score}%`,
        threshold: ">= 70%",
        source: "Audit Fisik",
      })),
    });
  }

  // 3. Tren pengaduan naik signifikan
  for (const tr of trends) {
    if (tr.rising) {
      const affected =
        tr.category === "DIGITAL"
          ? totalTunanetra + totalTunarungu
          : tr.category === "FISIK"
          ? totalDaksa + totalTunanetra
          : totalStudents;
      const severity = Math.min(100, tr.changePct * 1.6);
      const impact = Math.min(100, (affected / totalStudents) * 100);
      const priorityScore = Math.round(severity * 0.6 + impact * 0.4 + 18);

      recs.push({
        id: `trend-${tr.category.toLowerCase()}`,
        title: `Respons Lonjakan Pengaduan ${tr.label}`,
        unitName: "Seluruh Unit Terkait",
        action:
          tr.category === "DIGITAL"
            ? "Bentuk gugus tugas audit cepat dokumen PDF/gambar dan perbaikan navigasi keyboard/screen reader bersama PUSTIPANDA dan admin fakultas."
            : `Lakukan evaluasi akar masalah kategori ${tr.label} dan tetapkan SLA penanganan khusus pada unit dengan lonjakan tiket tertinggi.`,
        priorityScore: Math.min(95, priorityScore),
        priorityLevel: priorityScore >= 70 ? "Tinggi" : priorityScore >= 45 ? "Sedang" : "Rendah",
        dimension:
          tr.category === "DIGITAL"
            ? "Aksesibilitas Digital"
            : tr.category === "FISIK"
            ? "Aksesibilitas Fisik"
            : "Tata Kelola",
        affectedStudents: affected,
        evidence: [
          {
            metric: `Kenaikan keluhan ${tr.label} (2 bln terakhir)`,
            value: `+${tr.changePct}% (${tr.previousTwoMonths} -> ${tr.recentTwoMonths} tiket)`,
            threshold: "< 15%",
            source: "Analisis Tren Pengaduan",
          },
        ],
      });
    }
  }

  // 4. Tiket aktif tua (> 7 hari)
  const refDate = new Date(payload.referenceDate);
  const staleByUnit = new Map<string, { count: number; maxAge: number }>();
  for (const c of payload.complaints) {
    if (c.status === "SELESAI") continue;
    const age = Math.round(
      (refDate.getTime() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (age > 7) {
      const cur = staleByUnit.get(c.unitCode) ?? { count: 0, maxAge: 0 };
      staleByUnit.set(c.unitCode, {
        count: cur.count + 1,
        maxAge: Math.max(cur.maxAge, age),
      });
    }
  }

  for (const [unitCode, stat] of staleByUnit.entries()) {
    const u = unitMap.get(unitCode);
    const affected = u ? u.studentCount : 15;
    const priorityScore = Math.min(92, Math.round(45 + stat.maxAge * 1.5 + stat.count * 5));
    recs.push({
      id: `aging-${unitCode.toLowerCase()}`,
      title: `Eskalasi Penyelesaian Tiket Tertunda di ${u?.shortName ?? unitCode}`,
      unitCode,
      unitName: u?.shortName ?? unitCode,
      action: `Percepat penyelesaian ${stat.count} tiket aktif yang telah melewati ambang 7 hari (usia tertinggi ${stat.maxAge} hari) melalui rapat koordinasi mingguan PLD dan pimpinan unit.`,
      priorityScore,
      priorityLevel: priorityScore >= 70 ? "Tinggi" : priorityScore >= 45 ? "Sedang" : "Rendah",
      dimension: "Kualitas Layanan",
      affectedStudents: affected,
      evidence: [
        {
          metric: "Tiket aktif > 7 hari",
          value: `${stat.count} tiket (maks ${stat.maxAge} hari)`,
          threshold: "0 tiket > 7 hari",
          source: "Manajemen Pengaduan",
        },
      ],
    });
  }

  // 5. Pelatihan front office / komunikasi jika kepuasan petugas < 85 atau ada unit kepuasan < 80
  const lowSatUnits = payload.units
    .map((u) => {
      const unitSurveys = payload.surveys.filter((s) => s.unitCode === u.code);
      const overall = avg(unitSurveys.map((s) => s.overall));
      const petugas = avg(unitSurveys.map((s) => s.petugas));
      return { unit: u, overall, petugas, count: unitSurveys.length };
    })
    .filter((item) => item.overall !== null && (item.overall < 80 || (item.petugas ?? 100) < 84));

  for (const item of lowSatUnits.slice(0, 2)) {
    const ov = Number((item.overall ?? 80).toFixed(1));
    const pt = Number((item.petugas ?? 84).toFixed(1));
    const priorityScore = Math.min(88, Math.round(52 + (82 - ov) * 2));
    recs.push({
      id: `sat-${item.unit.code.toLowerCase()}`,
      title: `Pelatihan Layanan Inklusif Front Office ${item.unit.shortName}`,
      unitCode: item.unit.code,
      unitName: item.unit.shortName,
      action: `Selenggarakan pelatihan sensitivitas disabilitas dan standar komunikasi inklusif bagi petugas loket/akademik di ${item.unit.shortName}.`,
      priorityScore,
      priorityLevel: priorityScore >= 70 ? "Tinggi" : priorityScore >= 45 ? "Sedang" : "Rendah",
      dimension: "Kepuasan Pengguna",
      affectedStudents: item.unit.studentCount || 15,
      evidence: [
        {
          metric: `Indeks kepuasan ${item.unit.shortName}`,
          value: `${ov}/100`,
          threshold: ">= 80/100",
          source: "Survei Kepuasan",
        },
        {
          metric: "Skor aspek petugas",
          value: `${pt}/100`,
          threshold: ">= 84/100",
          source: "Survei Kepuasan",
        },
      ],
    });
  }

  return recs.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 10);
}
