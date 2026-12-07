import type { DisabilityKey } from "../labels";
import type { UserRole } from "./rbac";

export interface DemoAccountRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  unitCode: string;
  unitLabel: string;
  disabilityType?: DisabilityKey;
}

export interface PublicDemoAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  unitCode: string;
  unitLabel: string;
  demoPasswordHint: string;
}

const DEMO_USERS: DemoAccountRecord[] = [
  {
    id: "usr-mhs-0102",
    email: "mahasiswa@uinjkt.ac.id",
    password: "uin12345",
    name: "Aulia Rahmawati (MHS-0102)",
    role: "MAHASISWA",
    unitCode: "FSH",
    unitLabel: "Fakultas Syariah & Hukum",
    disabilityType: "TUNANETRA",
  },
  {
    id: "usr-dosen-01",
    email: "dosen@uinjkt.ac.id",
    password: "uin12345",
    name: "Dr. Hendra Wijaya, M.Ag.",
    role: "DOSEN",
    unitCode: "FITK",
    unitLabel: "Fakultas Ilmu Tarbiyah & Keguruan",
  },
  {
    id: "usr-petugas-fsh",
    email: "petugas.fsh@uinjkt.ac.id",
    password: "uin12345",
    name: "Rina Marlina (Petugas FSH)",
    role: "PETUGAS_UNIT",
    unitCode: "FSH",
    unitLabel: "Fakultas Syariah & Hukum",
  },
  {
    id: "usr-pengelola-pld",
    email: "pengelola@uinjkt.ac.id",
    password: "uin12345",
    name: "Nadia Kusuma (Pengelola PLD/CSSN)",
    role: "PENGELOLA",
    unitCode: "PLD",
    unitLabel: "Pusat Layanan Disabilitas",
  },
  {
    id: "usr-pimpinan-01",
    email: "pimpinan@uinjkt.ac.id",
    password: "uin12345",
    name: "Prof. Dr. Ahmad Fauzi (Wakil Rektor)",
    role: "PIMPINAN",
    unitCode: "REKTORAT",
    unitLabel: "Rektorat UIN Jakarta",
  },
  {
    id: "usr-admin-it",
    email: "admin.it@uinjkt.ac.id",
    password: "uin12345",
    name: "Fajar Nugroho (Tim IT PUSTIPANDA)",
    role: "ADMIN_IT",
    unitCode: "PUSTIPANDA",
    unitLabel: "PUSTIPANDA UIN Jakarta",
  },
];

export const PUBLIC_DEMO_ACCOUNTS: PublicDemoAccount[] = DEMO_USERS.map((u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  unitCode: u.unitCode,
  unitLabel: u.unitLabel,
  demoPasswordHint: u.password,
}));

function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export function verifyUserCredentials(
  email: string,
  password: string
): Omit<DemoAccountRecord, "password"> | null {
  const normalized = email.trim().toLowerCase();
  const user = DEMO_USERS.find((u) => u.email.toLowerCase() === normalized);
  const validPass = constantTimeEqual(
    password,
    user ? user.password : "uin12345-dummy-pad"
  );
  if (!user || !validPass) return null;
  const { password: _omitted, ...safeUser } = user;
  void _omitted;
  return safeUser;
}
