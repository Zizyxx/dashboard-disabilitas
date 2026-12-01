import type { ComplaintCategoryKey, UrgencyKey } from "../labels";
import type { ClassificationResult } from "./types";

const CATEGORY_LEXICON: Record<ComplaintCategoryKey, { term: string; weight: number }[]> = {
  DIGITAL: [
    { term: "screen reader", weight: 3.0 },
    { term: "pembaca layar", weight: 3.0 },
    { term: "ais", weight: 2.2 },
    { term: "e-semesta", weight: 2.5 },
    { term: "website", weight: 2.2 },
    { term: "portal", weight: 2.0 },
    { term: "keyboard", weight: 2.2 },
    { term: "alt text", weight: 2.8 },
    { term: "teks alternatif", weight: 2.8 },
    { term: "kontras", weight: 2.2 },
    { term: "heading", weight: 2.2 },
    { term: "captcha", weight: 2.5 },
    { term: "pdf", weight: 1.8 },
    { term: "gambar", weight: 1.4 },
    { term: "menu", weight: 1.5 },
    { term: "navigasi", weight: 1.8 },
    { term: "aplikasi", weight: 1.6 },
    { term: "login", weight: 1.8 },
    { term: "sistem", weight: 1.2 },
    { term: "digital", weight: 2.0 },
    { term: "nvda", weight: 2.8 },
    { term: "jaws", weight: 2.8 },
    { term: "talkback", weight: 2.8 },
  ],
  FISIK: [
    { term: "ramp", weight: 3.0 },
    { term: "kursi roda", weight: 2.5 },
    { term: "lift", weight: 2.8 },
    { term: "elevator", weight: 2.8 },
    { term: "toilet", weight: 2.8 },
    { term: "guiding block", weight: 3.0 },
    { term: "ubin pemandu", weight: 3.0 },
    { term: "ruang layanan", weight: 2.5 },
    { term: "meja layanan", weight: 2.5 },
    { term: "tangga", weight: 2.2 },
    { term: "parkir", weight: 1.8 },
    { term: "koridor", weight: 2.0 },
    { term: "gedung", weight: 1.6 },
    { term: "pintu", weight: 1.8 },
    { term: "jalur akses", weight: 2.5 },
    { term: "braille", weight: 1.8 },
    { term: "lantai", weight: 1.6 },
    { term: "fasilitas", weight: 1.5 },
    { term: "pegangan", weight: 2.0 },
    { term: "handrail", weight: 2.2 },
  ],
  AKADEMIK: [
    { term: "ujian", weight: 2.8 },
    { term: "kuliah", weight: 2.2 },
    { term: "perkuliahan", weight: 2.4 },
    { term: "dosen", weight: 2.2 },
    { term: "materi", weight: 2.0 },
    { term: "modul", weight: 2.0 },
    { term: "silabus", weight: 2.2 },
    { term: "tugas", weight: 1.8 },
    { term: "skripsi", weight: 2.4 },
    { term: "praktikum", weight: 2.2 },
    { term: "laboratorium", weight: 2.0 },
    { term: "kelas", weight: 1.8 },
    { term: "subtitle", weight: 2.5 },
    { term: "transkrip", weight: 2.2 },
    { term: "perpanjangan waktu", weight: 2.8 },
    { term: "krs", weight: 2.0 },
    { term: "nilai", weight: 1.6 },
    { term: "akademik", weight: 2.4 },
    { term: "semester", weight: 1.6 },
  ],
  KOMUNIKASI: [
    { term: "petugas", weight: 2.6 },
    { term: "staf", weight: 2.4 },
    { term: "front office", weight: 2.8 },
    { term: "juru bahasa isyarat", weight: 3.0 },
    { term: "bahasa isyarat", weight: 2.8 },
    { term: "jbi", weight: 2.8 },
    { term: "bisindo", weight: 2.8 },
    { term: "komunikasi", weight: 2.4 },
    { term: "ramah", weight: 1.8 },
    { term: "sikap", weight: 2.0 },
    { term: "pengumuman", weight: 1.8 },
    { term: "informasi suara", weight: 2.2 },
    { term: "seminar", weight: 1.8 },
    { term: "pendengar", weight: 1.6 },
    { term: "loket", weight: 2.2 },
    { term: "pelayanan", weight: 1.6 },
  ],
  TATA_KELOLA: [
    { term: "prosedur", weight: 2.8 },
    { term: "sop", weight: 3.0 },
    { term: "alur", weight: 2.2 },
    { term: "kebijakan", weight: 2.8 },
    { term: "tindak lanjut", weight: 2.6 },
    { term: "pendampingan", weight: 2.0 },
    { term: "birokrasi", weight: 2.6 },
    { term: "koordinasi", weight: 2.5 },
    { term: "surat", weight: 2.0 },
    { term: "permohonan", weight: 2.2 },
    { term: "data", weight: 1.8 },
    { term: "monitoring", weight: 2.2 },
    { term: "evaluasi", weight: 2.0 },
    { term: "terlambat", weight: 1.8 },
    { term: "tidak ada kabar", weight: 2.6 },
    { term: "tata kelola", weight: 3.0 },
    { term: "regulasi", weight: 2.6 },
  ],
};

const CRITICAL_KEYWORDS = [
  "tidak bisa",
  "tidak dapat",
  "terhalang",
  "terkunci",
  "darurat",
  "ujian",
  "jatuh",
  "bahaya",
  "tenggat",
  "rusak",
  "gagal",
  "mati total",
];

const MEDIUM_KEYWORDS = [
  "lambat",
  "belum",
  "kurang",
  "sulit",
  "terputus",
  "tanpa",
  "terbatas",
  "membingungkan",
];

export function detectUrgency(
  text: string,
  openAgeDays: number = 0
): { urgency: UrgencyKey; reasons: string[] } {
  const lower = text.toLowerCase();
  const reasons: string[] = [];

  const matchedCritical = CRITICAL_KEYWORDS.filter((kw) => lower.includes(kw));
  const matchedMedium = MEDIUM_KEYWORDS.filter((kw) => lower.includes(kw));

  let level: "TINGGI" | "SEDANG" | "RENDAH" = "RENDAH";

  if (matchedCritical.length > 0) {
    level = "TINGGI";
    reasons.push(`Kata kunci kritis terdeteksi: "${matchedCritical.slice(0, 3).join('", "')}"`);
  } else if (matchedMedium.length > 0) {
    level = "SEDANG";
    reasons.push(`Indikator hambatan sedang: "${matchedMedium.slice(0, 3).join('", "')}"`);
  } else {
    reasons.push("Tidak ada kata kunci darurat; dikategorikan prioritas standar");
  }

  if (openAgeDays > 7 && level !== "TINGGI") {
    level = level === "RENDAH" ? "SEDANG" : "TINGGI";
    reasons.push(`Eskalasi otomatis karena usia pengaduan terbuka ${openAgeDays} hari (> 7 hari)`);
  }

  return { urgency: level, reasons };
}

export function classifyComplaintFallback(
  text: string,
  openAgeDays: number = 0
): ClassificationResult {
  const lower = text.toLowerCase();
  const scores: Record<ComplaintCategoryKey, number> = {
    DIGITAL: 0,
    FISIK: 0,
    AKADEMIK: 0,
    KOMUNIKASI: 0,
    TATA_KELOLA: 0,
  };
  const matchedByCat: Record<ComplaintCategoryKey, string[]> = {
    DIGITAL: [],
    FISIK: [],
    AKADEMIK: [],
    KOMUNIKASI: [],
    TATA_KELOLA: [],
  };

  for (const [cat, entries] of Object.entries(CATEGORY_LEXICON) as [
    ComplaintCategoryKey,
    { term: string; weight: number }[]
  ][]) {
    for (const { term, weight } of entries) {
      if (lower.includes(term)) {
        scores[cat] += weight;
        matchedByCat[cat].push(term);
      }
    }
  }

  let bestCat: ComplaintCategoryKey = "DIGITAL";
  let bestScore = -1;
  let totalScore = 0;

  for (const [cat, sc] of Object.entries(scores) as [ComplaintCategoryKey, number][]) {
    totalScore += sc;
    if (sc > bestScore) {
      bestScore = sc;
      bestCat = cat;
    }
  }

  let confidence = 0.45;
  if (totalScore > 0) {
    const share = bestScore / totalScore;
    confidence = Math.min(0.96, Math.max(0.52, Number((0.45 + share * 0.5).toFixed(2))));
  } else {
    bestCat = "TATA_KELOLA";
  }

  const { urgency, reasons } = detectUrgency(text, openAgeDays);

  return {
    category: bestCat,
    confidence,
    urgency,
    urgencyReasons: reasons,
    matchedKeywords: matchedByCat[bestCat].slice(0, 5),
  };
}
