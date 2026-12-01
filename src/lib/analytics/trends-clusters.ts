import { COMPLAINT_CATEGORY_LABELS, COMPLAINT_CATEGORY_ORDER, type ComplaintCategoryKey } from "../labels";
import type { CategoryTrend, ComplaintCluster, ComplaintInput } from "./types";

function monthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function linearSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;
  return Number(((n * sumXY - sumX * sumY) / denom).toFixed(2));
}

export function computeTrends(
  complaints: ComplaintInput[],
  referenceDate: Date
): CategoryTrend[] {
  // Bangun daftar 6 bulan terakhir (termasuk bulan referensi)
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    months.push(monthKey(d));
  }

  return COMPLAINT_CATEGORY_ORDER.map((category) => {
    const countsByMonth = new Map<string, number>();
    for (const m of months) countsByMonth.set(m, 0);

    for (const c of complaints) {
      if (c.category !== category) continue;
      const mk = monthKey(new Date(c.createdAt));
      if (countsByMonth.has(mk)) {
        countsByMonth.set(mk, (countsByMonth.get(mk) ?? 0) + 1);
      }
    }

    const monthlyCounts = months.map((m) => ({
      month: m,
      count: countsByMonth.get(m) ?? 0,
    }));

    const series = monthlyCounts.map((mc) => mc.count);
    const recentTwoMonths = series[4] + series[5];
    const previousTwoMonths = series[2] + series[3];

    let changePct = 0;
    if (previousTwoMonths > 0) {
      changePct = Math.round(((recentTwoMonths - previousTwoMonths) / previousTwoMonths) * 100);
    } else if (recentTwoMonths > 0) {
      changePct = 100;
    }

    const slope = linearSlope(series);
    const rising = changePct >= 15 && slope > 0;
    const label = COMPLAINT_CATEGORY_LABELS[category];

    const narrative =
      changePct > 0
        ? `Keluhan ${label} naik ${changePct}% dalam dua bulan terakhir (${previousTwoMonths} -> ${recentTwoMonths} tiket).`
        : changePct < 0
        ? `Keluhan ${label} turun ${Math.abs(changePct)}% dalam dua bulan terakhir (${previousTwoMonths} -> ${recentTwoMonths} tiket).`
        : `Keluhan ${label} stabil dalam dua bulan terakhir (${recentTwoMonths} tiket).`;

    return {
      category,
      label,
      recentTwoMonths,
      previousTwoMonths,
      changePct,
      slope,
      rising,
      monthlyCounts,
      narrative,
    };
  });
}

interface ClusterTheme {
  id: string;
  terms: string[];
  keywords: string[];
  defaultCategory: ComplaintCategoryKey;
}

const CLUSTER_THEMES: ClusterTheme[] = [
  {
    id: "screen-reader-digital",
    terms: ["aksesibilitas digital", "screen reader", "dokumen gambar", "navigasi komponen"],
    keywords: ["screen reader", "pembaca layar", "nvda", "talkback", "alt text", "teks alternatif", "gambar", "pdf", "navigasi", "keyboard", "heading", "captcha"],
    defaultCategory: "DIGITAL",
  },
  {
    id: "jalur-fisik-ramp-lift",
    terms: ["fasilitas fisik", "akses ramp", "lift suara", "toilet aksesibel", "guiding block"],
    keywords: ["ramp", "lift", "toilet", "guiding block", "meja layanan", "ruang layanan", "parkir", "koridor", "kursi roda"],
    defaultCategory: "FISIK",
  },
  {
    id: "akses-materi-ujian",
    terms: ["dukungan akademik", "materi kuliah", "perpanjangan ujian", "subtitle video"],
    keywords: ["ujian", "materi", "kuliah", "perkuliahan", "subtitle", "perpanjangan", "modul", "dosen", "praktikum"],
    defaultCategory: "AKADEMIK",
  },
  {
    id: "komunikasi-jbi-petugas",
    terms: ["komunikasi layanan", "sensitivitas petugas", "juru bahasa isyarat", "front office"],
    keywords: ["petugas", "juru bahasa isyarat", "bahasa isyarat", "front office", "staf", "seminar", "loket", "komunikasi"],
    defaultCategory: "KOMUNIKASI",
  },
  {
    id: "prosedur-tata-kelola",
    terms: ["tata kelola", "prosedur pendampingan", "tindak lanjut", "koordinasi unit"],
    keywords: ["prosedur", "sop", "tindak lanjut", "koordinasi", "pendampingan", "permohonan", "kabar", "kebijakan"],
    defaultCategory: "TATA_KELOLA",
  },
];

export function computeClustersFallback(complaints: ComplaintInput[]): ComplaintCluster[] {
  if (complaints.length === 0) return [];

  const buckets = new Map<string, ComplaintInput[]>();
  for (const theme of CLUSTER_THEMES) {
    buckets.set(theme.id, []);
  }

  for (const c of complaints) {
    const text = `${c.summary} ${c.description}`.toLowerCase();
    let bestId = CLUSTER_THEMES[4].id;
    let bestHits = 0;

    for (const theme of CLUSTER_THEMES) {
      let hits = 0;
      for (const kw of theme.keywords) {
        if (text.includes(kw)) hits += 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestId = theme.id;
      }
    }

    if (bestHits === 0) {
      const byCategory = CLUSTER_THEMES.find((t) => t.defaultCategory === c.category);
      if (byCategory) bestId = byCategory.id;
    }

    buckets.get(bestId)?.push(c);
  }

  const results: ComplaintCluster[] = [];
  for (const theme of CLUSTER_THEMES) {
    const items = buckets.get(theme.id) ?? [];
    if (items.length === 0) continue;

    const catCounts = new Map<ComplaintCategoryKey, number>();
    for (const it of items) {
      catCounts.set(it.category, (catCounts.get(it.category) ?? 0) + 1);
    }
    let dominantCategory = theme.defaultCategory;
    let maxCount = 0;
    for (const [cat, cnt] of catCounts.entries()) {
      if (cnt > maxCount) {
        maxCount = cnt;
        dominantCategory = cat;
      }
    }

    results.push({
      id: theme.id,
      label: theme.terms.join(" -> "),
      terms: theme.terms,
      count: items.length,
      dominantCategory,
      sampleTickets: items.slice(0, 3).map((it) => ({
        ticketCode: it.ticketCode,
        summary: it.summary,
        unitCode: it.unitCode,
      })),
    });
  }

  return results.sort((a, b) => b.count - a.count);
}
