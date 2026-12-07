export type UserRole =
  | "MAHASISWA"
  | "DOSEN"
  | "PETUGAS_UNIT"
  | "PENGELOLA"
  | "PIMPINAN"
  | "ADMIN_IT";

export type Permission =
  | "portal:access"
  | "complaint:create"
  | "complaint:confirm_own"
  | "complaint:manage"
  | "assistance:create"
  | "assistance:manage"
  | "survey:submit"
  | "dosen:support_log"
  | "dashboard:view"
  | "students:view"
  | "audit:physical:view"
  | "audit:digital:view"
  | "audit:write"
  | "complaints:view"
  | "ai:view"
  | "decisions:manage"
  | "profile:verify"
  | "reports:export"
  | "integration:manage";

export const ALL_ROLES: UserRole[] = [
  "MAHASISWA",
  "DOSEN",
  "PETUGAS_UNIT",
  "PENGELOLA",
  "PIMPINAN",
  "ADMIN_IT",
];

export const ROLE_LABELS: Record<UserRole, string> = {
  MAHASISWA: "Mahasiswa / Pengguna Disabilitas",
  DOSEN: "Dosen Pengampu",
  PETUGAS_UNIT: "Petugas Unit Layanan",
  PENGELOLA: "Pengelola Layanan (PLD / CSSN)",
  PIMPINAN: "Pimpinan Perguruan Tinggi",
  ADMIN_IT: "Tim IT / Admin Integrasi",
};

export const ROLE_SHORT_LABELS: Record<UserRole, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen",
  PETUGAS_UNIT: "Petugas Unit",
  PENGELOLA: "Pengelola PLD",
  PIMPINAN: "Pimpinan",
  ADMIN_IT: "Admin IT",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  MAHASISWA:
    "Mengakses panduan, mengajukan layanan pendampingan, menyampaikan pengaduan, mengonfirmasi penyelesaian tiket milik sendiri, dan mengisi survei kepuasan.",
  DOSEN:
    "Mencatat dukungan pembelajaran inklusif di kelas serta mengakses portal panduan dan pengaduan aksesibilitas.",
  PETUGAS_UNIT:
    "Menindaklanjuti pengaduan, memperbarui status perbaikan fisik/digital, dan memproses pengajuan bantuan pada unit terkait.",
  PENGELOLA:
    "Mengelola verifikasi mahasiswa disabilitas, pengaduan, bantuan, audit fisik/digital, AI Insight, serta ekspor laporan.",
  PIMPINAN:
    "Memantau seluruh KPI tata kelola inklusif, skor risiko unit, rekomendasi AI, dan mengunduh laporan (mode baca).",
  ADMIN_IT:
    "Mengelola integrasi data AIS/e-Semesta, memeriksa otorisasi sumber data, serta memiliki akses penuh monitoring dan matriks hak akses.",
};

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  MAHASISWA: "/portal",
  DOSEN: "/dosen",
  PETUGAS_UNIT: "/",
  PENGELOLA: "/",
  PIMPINAN: "/",
  ADMIN_IT: "/",
};

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  MAHASISWA: [
    "portal:access",
    "complaint:create",
    "complaint:confirm_own",
    "assistance:create",
    "survey:submit",
  ],
  DOSEN: [
    "portal:access",
    "complaint:create",
    "complaint:confirm_own",
    "dosen:support_log",
  ],
  PETUGAS_UNIT: [
    "dashboard:view",
    "audit:physical:view",
    "audit:digital:view",
    "audit:write",
    "complaints:view",
    "complaint:create",
    "complaint:manage",
    "assistance:manage",
  ],
  PENGELOLA: [
    "portal:access",
    "dashboard:view",
    "students:view",
    "profile:verify",
    "audit:physical:view",
    "audit:digital:view",
    "audit:write",
    "complaints:view",
    "complaint:create",
    "complaint:manage",
    "assistance:manage",
    "ai:view",
    "decisions:manage",
    "reports:export",
    "dosen:support_log",
  ],
  PIMPINAN: [
    "dashboard:view",
    "students:view",
    "audit:physical:view",
    "audit:digital:view",
    "complaints:view",
    "ai:view",
    "decisions:manage",
    "reports:export",
  ],
  ADMIN_IT: [
    "portal:access",
    "complaint:create",
    "complaint:confirm_own",
    "complaint:manage",
    "assistance:create",
    "assistance:manage",
    "survey:submit",
    "dosen:support_log",
    "dashboard:view",
    "students:view",
    "profile:verify",
    "audit:physical:view",
    "audit:digital:view",
    "audit:write",
    "complaints:view",
    "ai:view",
    "decisions:manage",
    "reports:export",
    "integration:manage",
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getRequiredPermissionForRoute(pathname: string): Permission | null {
  if (pathname === "/") return "dashboard:view";
  if (pathname.startsWith("/portal")) return "portal:access";
  if (pathname.startsWith("/dosen")) return "dosen:support_log";
  if (pathname.startsWith("/students")) return "students:view";
  if (pathname.startsWith("/audit/physical")) return "audit:physical:view";
  if (pathname.startsWith("/audit/digital")) return "audit:digital:view";
  if (pathname.startsWith("/complaints")) return "complaints:view";
  if (pathname.startsWith("/ai-insight")) return "ai:view";
  if (pathname.startsWith("/reports")) return "reports:export";
  if (pathname.startsWith("/admin/integration")) return "integration:manage";
  return null;
}

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  const required = getRequiredPermissionForRoute(pathname);
  if (!required) return true;
  return hasPermission(role, required);
}
