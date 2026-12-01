export type DisabilityKey =
  | "TUNANETRA"
  | "TUNARUNGU"
  | "DAKSA"
  | "NEURODIVERGEN"
  | "LAINNYA";

export type FacilityComponentKey =
  | "RAMP"
  | "LIFT"
  | "TOILET"
  | "GUIDING_BLOCK"
  | "RUANG_LAYANAN";

export type ComplaintCategoryKey =
  | "DIGITAL"
  | "FISIK"
  | "AKADEMIK"
  | "KOMUNIKASI"
  | "TATA_KELOLA";

export type UrgencyKey = "TINGGI" | "SEDANG" | "RENDAH";
export type ComplaintStatusKey = "PROSES" | "DITANGANI" | "SELESAI";
export type UnitTypeKey = "FAKULTAS" | "UNIT_LAYANAN";

export const DISABILITY_LABELS: Record<DisabilityKey, string> = {
  TUNANETRA: "Tunanetra",
  TUNARUNGU: "Tunarungu",
  DAKSA: "Daksa",
  NEURODIVERGEN: "Neurodivergen",
  LAINNYA: "Lainnya",
};

export const DISABILITY_ORDER: DisabilityKey[] = [
  "TUNANETRA",
  "TUNARUNGU",
  "DAKSA",
  "NEURODIVERGEN",
  "LAINNYA",
];

export const FACILITY_COMPONENT_LABELS: Record<FacilityComponentKey, string> = {
  RAMP: "Ramp",
  LIFT: "Lift",
  TOILET: "Toilet Aksesibel",
  GUIDING_BLOCK: "Guiding Block",
  RUANG_LAYANAN: "Ruang Layanan",
};

export const FACILITY_COMPONENT_ORDER: FacilityComponentKey[] = [
  "RAMP",
  "LIFT",
  "TOILET",
  "GUIDING_BLOCK",
  "RUANG_LAYANAN",
];

export const COMPLAINT_CATEGORY_LABELS: Record<ComplaintCategoryKey, string> = {
  DIGITAL: "Digital",
  FISIK: "Fisik",
  AKADEMIK: "Akademik",
  KOMUNIKASI: "Komunikasi",
  TATA_KELOLA: "Tata Kelola",
};

export const COMPLAINT_CATEGORY_ORDER: ComplaintCategoryKey[] = [
  "DIGITAL",
  "FISIK",
  "AKADEMIK",
  "KOMUNIKASI",
  "TATA_KELOLA",
];

export const URGENCY_LABELS: Record<UrgencyKey, string> = {
  TINGGI: "Tinggi",
  SEDANG: "Sedang",
  RENDAH: "Rendah",
};

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatusKey, string> = {
  PROSES: "Proses",
  DITANGANI: "Ditangani",
  SELESAI: "Selesai",
};

export const UNIT_TYPE_LABELS: Record<UnitTypeKey, string> = {
  FAKULTAS: "Fakultas",
  UNIT_LAYANAN: "Unit Layanan",
};

export const PERIOD_LABELS: Record<string, string> = {
  "3m": "3 Bulan Terakhir",
  "6m": "6 Bulan Terakhir",
  "12m": "12 Bulan Terakhir",
  ytd: "Tahun Berjalan (YTD)",
};

export function digitalCriterionLevel(score: number): {
  label: "Baik" | "Cukup" | "Perlu perbaikan";
  tone: "success" | "warning" | "danger";
} {
  if (score >= 85) return { label: "Baik", tone: "success" };
  if (score >= 70) return { label: "Cukup", tone: "warning" };
  return { label: "Perlu perbaikan", tone: "danger" };
}

export function physicalScoreLevel(score: number): {
  label: "Layak" | "Perlu Peningkatan" | "Kritis";
  tone: "success" | "warning" | "danger";
} {
  if (score >= 80) return { label: "Layak", tone: "success" };
  if (score >= 70) return { label: "Perlu Peningkatan", tone: "warning" };
  return { label: "Kritis", tone: "danger" };
}
