import { classifyComplaint } from "../analytics";
import type { AnalyzePayload, DigitalAuditInput, PhysicalAuditInput } from "../analytics/types";
import type { DashboardFilters } from "../filters";
import { formatAgeDays, formatMonthShort } from "../format";
import {
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINT_STATUS_LABELS,
  DISABILITY_LABELS,
  DISABILITY_ORDER,
  FACILITY_COMPONENT_LABELS,
  FACILITY_COMPONENT_ORDER,
  URGENCY_LABELS,
  type ComplaintCategoryKey,
  type ComplaintStatusKey,
  type DisabilityKey,
  type FacilityComponentKey,
  type UnitTypeKey,
  type UrgencyKey,
} from "../labels";

interface DemoUnit {
  id: string;
  code: string;
  name: string;
  shortName: string;
  type: UnitTypeKey;
}

interface DemoStudent {
  id: string;
  nim: string;
  initials: string;
  gender: "L" | "P";
  programStudi: string;
  cohortYear: number;
  disabilityType: DisabilityKey;
  needsAssistance: boolean;
  assistanceTypes: string[];
  registeredAt: Date;
  unitId: string;
  unitCode: string;
  unitName: string;
  unitShortName: string;
}

export type AuditValidationStatus = "TERVALIDASI" | "MENUNGGU_VALIDASI" | "PERLU_REVISI";

interface DemoBuilding {
  id: string;
  name: string;
  unitId: string;
  unitCode: string;
  unitName: string;
  unitShortName: string;
  audits: {
    id: string;
    component: FacilityComponentKey;
    score: number;
    finding: string;
    recommendation: string;
    auditedAt: Date;
    auditor: string;
    validationStatus?: AuditValidationStatus;
    evidenceRef?: string;
    validationNote?: string;
  }[];
}

interface DemoDigitalSystem {
  id: string;
  name: string;
  url: string;
  category: string;
  unitCode: string;
  unitShortName: string;
  audits: {
    id: string;
    screenReader: number;
    keyboard: number;
    headingStructure: number;
    altText: number;
    colorContrast: number;
    overall: number;
    findings: string;
    auditedAt: Date;
    auditor: string;
    validationStatus?: AuditValidationStatus;
    evidenceRef?: string;
    validationNote?: string;
  }[];
}

interface DemoComplaint {
  id: string;
  ticketCode: string;
  summary: string;
  description: string;
  category: ComplaintCategoryKey;
  urgency: UrgencyKey;
  status: ComplaintStatusKey;
  channel: string;
  reporterEmail?: string;
  disabilityType: DisabilityKey | null;
  unitId: string;
  unitCode: string;
  unitShortName: string;
  createdAt: Date;
  resolvedAt: Date | null;
  aiCategory: ComplaintCategoryKey | null;
  aiUrgency: UrgencyKey | null;
  aiConfidence: number | null;
  updates: {
    id: string;
    status: ComplaintStatusKey;
    note: string;
    actor: string;
    createdAt: Date;
  }[];
}

interface DemoSurvey {
  id: string;
  unitCode: string;
  unitShortName: string;
  disabilityType: DisabilityKey;
  fisik: number;
  digital: number;
  petugas: number;
  akademik: number;
  overall: number;
  comment: string | null;
  submittedAt: Date;
}

interface DemoMetric {
  unitCode: string;
  month: Date;
  serviceRequests: number;
  onTimeServices: number;
  assistanceSessions: number;
}

export interface DemoStore {
  units: DemoUnit[];
  students: DemoStudent[];
  buildings: DemoBuilding[];
  systems: DemoDigitalSystem[];
  complaints: DemoComplaint[];
  surveys: DemoSurvey[];
  metrics: DemoMetric[];
}

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function daysAgo(now: Date, days: number, rand?: () => number): Date {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  const hour = rand ? 8 + Math.floor(rand() * 9) : 10;
  const min = rand ? Math.floor(rand() * 60) : 0;
  d.setHours(hour, min, 0, 0);
  return d;
}

const UNITS_META: {
  code: string;
  name: string;
  shortName: string;
  type: UnitTypeKey;
  studentCount: number;
  prodi: string[];
  building: string;
}[] = [
  { code: "FITK", name: "Fakultas Ilmu Tarbiyah dan Keguruan", shortName: "FITK", type: "FAKULTAS", studentCount: 22, prodi: ["Pendidikan Agama Islam", "Pendidikan Bahasa Inggris", "Pendidikan Matematika", "PGMI"], building: "Gedung FITK" },
  { code: "FSH", name: "Fakultas Syariah dan Hukum", shortName: "FSH", type: "FAKULTAS", studentCount: 18, prodi: ["Hukum Keluarga", "Ilmu Hukum", "Hukum Ekonomi Syariah", "Perbandingan Mazhab"], building: "Gedung FSH" },
  { code: "FU", name: "Fakultas Ushuluddin", shortName: "FU", type: "FAKULTAS", studentCount: 10, prodi: ["Aqidah dan Filsafat Islam", "Ilmu Al-Qur'an dan Tafsir", "Studi Agama-Agama"], building: "Gedung Ushuluddin" },
  { code: "FDIKOM", name: "Fakultas Dakwah dan Ilmu Komunikasi", shortName: "FDIKOM", type: "FAKULTAS", studentCount: 16, prodi: ["Komunikasi dan Penyiaran Islam", "Jurnalistik", "Bimbingan dan Penyuluhan Islam"], building: "Gedung FDIKOM" },
  { code: "FEB", name: "Fakultas Ekonomi dan Bisnis", shortName: "FEB", type: "FAKULTAS", studentCount: 14, prodi: ["Manajemen", "Akuntansi", "Ekonomi Syariah", "Ekonomi Pembangunan"], building: "Gedung FEB" },
  { code: "FST", name: "Fakultas Sains dan Teknologi", shortName: "FST", type: "FAKULTAS", studentCount: 20, prodi: ["Teknik Informatika", "Sistem Informasi", "Matematika", "Biologi"], building: "Gedung FST" },
  { code: "FISIP", name: "Fakultas Ilmu Sosial dan Ilmu Politik", shortName: "FISIP", type: "FAKULTAS", studentCount: 15, prodi: ["Ilmu Politik", "Sosiologi", "Hubungan Internasional"], building: "Gedung FISIP" },
  { code: "FPSI", name: "Fakultas Psikologi", shortName: "FPSI", type: "FAKULTAS", studentCount: 13, prodi: ["Psikologi"], building: "Gedung Psikologi" },
  { code: "REKTORAT", name: "Administrasi Pusat / Gedung Rektorat", shortName: "Admin Pusat", type: "UNIT_LAYANAN", studentCount: 0, prodi: [], building: "Gedung Rektorat" },
  { code: "PERPUS", name: "Perpustakaan Utama", shortName: "Perpustakaan", type: "UNIT_LAYANAN", studentCount: 0, prodi: [], building: "Gedung Perpustakaan Utama" },
  { code: "PUSTIPANDA", name: "Pusat Teknologi Informasi dan Pangkalan Data", shortName: "PUSTIPANDA", type: "UNIT_LAYANAN", studentCount: 0, prodi: [], building: "Gedung PUSTIPANDA" },
  { code: "PLD", name: "Pusat Layanan Disabilitas", shortName: "PLD", type: "UNIT_LAYANAN", studentCount: 0, prodi: [], building: "Gedung Student Center (PLD)" },
];

function buildDemoStore(): DemoStore {
  const rand = createRng(2026);
  const now = new Date();

  const units: DemoUnit[] = UNITS_META.map((u, idx) => ({
    id: `unit-${idx + 1}`,
    code: u.code,
    name: u.name,
    shortName: u.shortName,
    type: u.type,
  }));
  const unitByCode = new Map(units.map((u) => [u.code, u]));

  const assistanceByDis: Record<DisabilityKey, string[][]> = {
    TUNANETRA: [["Pendamping baca", "Materi format braille/audio"], ["Orientasi mobilitas", "Alat bantu screen reader"], ["Pendamping ujian", "Materi format teks/Word"]],
    TUNARUNGU: [["Juru bahasa isyarat", "Notetaker/Captioning"], ["Notetaker perkuliahan", "Transkrip audio"], ["Juru bahasa isyarat"]],
    DAKSA: [["Aksesibilitas ruang kelas", "Pendamping mobilitas"], ["Kursi roda", "Ruang ujian lantai dasar"], ["Aksesibilitas ruang"]],
    NEURODIVERGEN: [["Perpanjangan waktu ujian", "Ruang ujian tenang"], ["Pendampingan akademik", "Jadwal terstruktur"], ["Ruang tenang", "Konseling berkala"]],
    LAINNYA: [["Konseling berkala"], ["Pendampingan akademik", "Fleksibilitas presensi"]],
  };

  const disabilityPool: DisabilityKey[] = [
    ...Array(28).fill("TUNANETRA"),
    ...Array(34).fill("TUNARUNGU"),
    ...Array(32).fill("DAKSA"),
    ...Array(22).fill("NEURODIVERGEN"),
    ...Array(12).fill("LAINNYA"),
  ];
  const shuffledDis = shuffle(disabilityPool, rand);
  const assistanceFlags = shuffle([...Array(45).fill(true), ...Array(128 - 45).fill(false)], rand);
  const initialsFirst = ["A", "B", "D", "E", "F", "H", "I", "K", "L", "M", "N", "R", "S", "T", "Y", "Z"];
  const initialsLast = ["A", "F", "H", "K", "M", "N", "P", "R", "S", "W", "Y"];

  const students: DemoStudent[] = [];
  let stuIdx = 0;
  for (const meta of UNITS_META) {
    if (meta.studentCount === 0) continue;
    const u = unitByCode.get(meta.code)!;
    for (let i = 0; i < meta.studentCount; i++) {
      const dis = shuffledDis[stuIdx];
      const needs = assistanceFlags[stuIdx];
      const cohort = pick([2022, 2023, 2024, 2025, 2026], rand);
      students.push({
        id: `stu-${stuIdx + 1}`,
        nim: `11${String(cohort).slice(2)}026${String(stuIdx + 1).padStart(4, "0")}`,
        initials: `${pick(initialsFirst, rand)}.${pick(initialsLast, rand)}.`,
        gender: rand() > 0.48 ? "P" : "L",
        programStudi: pick(meta.prodi, rand),
        cohortYear: cohort,
        disabilityType: dis,
        needsAssistance: needs,
        assistanceTypes: needs ? pick(assistanceByDis[dis], rand) : [],
        registeredAt: daysAgo(now, Math.floor(rand() * 340) + 5, rand),
        unitId: u.id,
        unitCode: u.code,
        unitName: u.name,
        unitShortName: u.shortName,
      });
      stuIdx += 1;
    }
  }

  const unitBias: Record<string, number> = {
    REKTORAT: 18, PERPUS: 16, FST: 6, PUSTIPANDA: 5, PLD: 4, FEB: 2,
    FPSI: 1, FDIKOM: 0, FISIP: -2, FU: -4, FITK: -5, FSH: -17,
  };
  const compCfg: Record<FacilityComponentKey, { base: number; low: string; ok: string; rec: string }> = {
    RAMP: { base: 81, low: "Kemiringan ramp melebihi standar 1:12 dan sering terhalang kendaraan parkir.", ok: "Jalur ramp tersedia dengan permukaan anti-selip dan pegangan ganda.", rec: "Pasang pembatas parkir di akses ramp dan perbaiki kemiringan lantai masuk." },
    LIFT: { base: 71, low: "Lift belum memiliki informasi suara penyebut lantai dan tombol braille pudar.", ok: "Lift berfungsi baik dengan tombol rendah yang mudah dijangkau kursi roda.", rec: "Tambahkan modul audio penyebut lantai serta pelat huruf timbul braille." },
    TOILET: { base: 66, low: "Toilet aksesibel lantai dasar sering terkunci dan ruang manuver kursi roda sempit.", ok: "Toilet ramah disabilitas dilengkapi handrail sisi dinding dan bel darurat.", rec: "Pastikan toilet aksesibel selalu terbuka dan pasang handrail standar serta pintu geser." },
    GUIDING_BLOCK: { base: 83, low: "Guiding block di koridor penghubung terputus dan sebagian tertutup pot.", ok: "Ubin pemandu jalur tunanetra terpasang konsisten dari gerbang hingga lobi.", rec: "Sambungkan jalur ubin pemandu yang terputus dan sterilkan koridor dari penghalang." },
    RUANG_LAYANAN: { base: 61, low: "Konfigurasi meja layanan terlalu tinggi dan belum ada loket khusus kursi roda.", ok: "Ruang layanan memiliki loket rendah ramah kursi roda dan kursi tunggu prioritas.", rec: "Sediakan meja layanan rendah (75 cm) dan area tunggu prioritas yang jelas." },
  };

  let auditSeq = 1;
  const buildings: DemoBuilding[] = UNITS_META.map((meta, idx) => {
    const u = unitByCode.get(meta.code)!;
    const bias = unitBias[meta.code] ?? 0;
    const audits: DemoBuilding["audits"] = [];
    for (const comp of FACILITY_COMPONENT_ORDER) {
      const cfg = compCfg[comp];
      const latestScore = clamp(cfg.base + bias + (rand() * 6 - 3), 40, 96);
      const prevScore = clamp(latestScore - (3 + Math.floor(rand() * 6)), 35, 92);
      audits.push({
        id: `pa-${auditSeq++}`,
        component: comp,
        score: latestScore,
        finding: latestScore < 72 ? cfg.low : cfg.ok,
        recommendation: cfg.rec,
        auditedAt: daysAgo(now, 10 + Math.floor(rand() * 15)),
        auditor: "Tim Audit Sarpras & PLD",
      });
      audits.push({
        id: `pa-${auditSeq++}`,
        component: comp,
        score: prevScore,
        finding: prevScore < 72 ? cfg.low : cfg.ok,
        recommendation: cfg.rec,
        auditedAt: daysAgo(now, 180 + Math.floor(rand() * 15)),
        auditor: "Tim Audit Sarpras & PLD",
      });
    }
    return {
      id: `bld-${idx + 1}`,
      name: meta.building,
      unitId: u.id,
      unitCode: u.code,
      unitName: u.name,
      unitShortName: u.shortName,
      audits,
    };
  });

  const systemsMeta = [
    { name: "AIS (Academic Information System)", url: "https://ais.uinjkt.ac.id", category: "Akademik", unitCode: "PUSTIPANDA", scores: { sr: 56, kb: 82, hd: 64, alt: 70, cc: 74 }, findings: "Menu navigasi dan tombol pengisian KRS belum terbaca optimal oleh screen reader; struktur heading melompat." },
    { name: "e-Semesta (LMS)", url: "https://e-semesta.uinjkt.ac.id", category: "Akademik", unitCode: "PUSTIPANDA", scores: { sr: 73, kb: 83, hd: 78, alt: 80, cc: 82 }, findings: "Navigasi keyboard baik, namun beberapa dokumen PDF unggahan dosen masih berbasis gambar." },
    { name: "Website FSH", url: "https://fsh.uinjkt.ac.id", category: "Informasi", unitCode: "FSH", scores: { sr: 58, kb: 66, hd: 60, alt: 56, cc: 70 }, findings: "Dokumen pengumuman berbasis gambar tanpa teks alternatif dan tombol form belum berlabel ARIA." },
    { name: "Website FITK", url: "https://fitk.uinjkt.ac.id", category: "Informasi", unitCode: "FITK", scores: { sr: 68, kb: 74, hd: 71, alt: 69, cc: 78 }, findings: "Beberapa infografis kegiatan dan PDF edaran belum dilengkapi teks alternatif." },
    { name: "Website FST", url: "https://fst.uinjkt.ac.id", category: "Informasi", unitCode: "FST", scores: { sr: 74, kb: 76, hd: 74, alt: 72, cc: 79 }, findings: "Struktur navigasi cukup baik, perlu perbaikan alt text pada arsip berita." },
    { name: "Website Utama Universitas", url: "https://uinjkt.ac.id", category: "Informasi", unitCode: "REKTORAT", scores: { sr: 76, kb: 78, hd: 75, alt: 72, cc: 80 }, findings: "Kontras warna baik, namun beberapa banner acara masih memerlukan teks deskriptif." },
    { name: "Perpustakaan Digital", url: "https://digilib.uinjkt.ac.id", category: "Perpustakaan", unitCode: "PERPUS", scores: { sr: 88, kb: 87, hd: 89, alt: 86, cc: 91 }, findings: "Perpustakaan digital menunjukkan tingkat aksesibilitas paling baik dengan dukungan NVDA dan keyboard." },
    { name: "Portal Layanan PLD Online", url: "https://pld.uinjkt.ac.id", category: "Layanan", unitCode: "PLD", scores: { sr: 84, kb: 82, hd: 83, alt: 80, cc: 86 }, findings: "Aksesibilitas formulir permohonan pendamping baik, perlu penambahan transkrip video panduan." },
  ];

  const systems: DemoDigitalSystem[] = systemsMeta.map((ds, idx) => {
    const u = unitByCode.get(ds.unitCode);
    const overall = Math.round((ds.scores.sr + ds.scores.kb + ds.scores.hd + ds.scores.alt + ds.scores.cc) / 5);
    return {
      id: `sys-${idx + 1}`,
      name: ds.name,
      url: ds.url,
      category: ds.category,
      unitCode: u?.code ?? "PUSAT",
      unitShortName: u?.shortName ?? "Universitas",
      audits: [
        {
          id: `da-${idx * 2 + 1}`,
          screenReader: ds.scores.sr,
          keyboard: ds.scores.kb,
          headingStructure: ds.scores.hd,
          altText: ds.scores.alt,
          colorContrast: ds.scores.cc,
          overall,
          findings: ds.findings,
          auditedAt: daysAgo(now, 14),
          auditor: "Tim Audit Aksesibilitas Digital",
        },
        {
          id: `da-${idx * 2 + 2}`,
          screenReader: Math.max(40, ds.scores.sr - 4),
          keyboard: Math.max(45, ds.scores.kb - 3),
          headingStructure: Math.max(45, ds.scores.hd - 4),
          altText: Math.max(40, ds.scores.alt - 5),
          colorContrast: Math.max(55, ds.scores.cc - 3),
          overall: Math.max(45, overall - 4),
          findings: ds.findings,
          auditedAt: daysAgo(now, 185),
          auditor: "Tim Audit Aksesibilitas Digital",
        },
      ],
    };
  });

  const activeBlueprints: { code: string; unit: string; cat: ComplaintCategoryKey; status: ComplaintStatusKey; ageDays: number; summary: string; desc: string; dis: DisabilityKey }[] = [
    { code: "PGD-1021", unit: "FITK", cat: "DIGITAL", status: "PROSES", ageDays: 3, summary: "Menu AIS tidak terbaca screen reader", desc: "Menu pengisian KRS tidak terbaca oleh screen reader NVDA di browser.", dis: "TUNANETRA" },
    { code: "PGD-1020", unit: "FSH", cat: "FISIK", status: "PROSES", ageDays: 14, summary: "Akses ramp terhalang parkir motor", desc: "Ramp pintu barat Gedung FSH terhalang motor parkir dan tidak bisa dilalui kursi roda.", dis: "DAKSA" },
    { code: "PGD-1019", unit: "FSH", cat: "DIGITAL", status: "PROSES", ageDays: 12, summary: "Dokumen PDF pengumuman FSH berupa gambar tanpa alt text", desc: "Pengumuman jadwal ujian FSH tidak bisa dibaca pembaca layar.", dis: "TUNANETRA" },
    { code: "PGD-1018", unit: "FSH", cat: "FISIK", status: "DITANGANI", ageDays: 10, summary: "Toilet aksesibel lantai dasar FSH terkunci", desc: "Kunci toilet khusus kursi roda tidak tersedia di lobi.", dis: "DAKSA" },
    { code: "PGD-1017", unit: "FSH", cat: "DIGITAL", status: "PROSES", ageDays: 8, summary: "Formulir layanan akademik FSH tidak bisa navigasi keyboard", desc: "Tombol kirim form surat tidak dapat dijangkau dengan Tab.", dis: "TUNANETRA" },
    { code: "PGD-1016", unit: "FSH", cat: "KOMUNIKASI", status: "DITANGANI", ageDays: 9, summary: "Petugas loket FSH belum memahami komunikasi tunarungu", desc: "Pelayanan loket masih tanpa media tulis atau gerak bibir jelas.", dis: "TUNARUNGU" },
    { code: "PGD-1015", unit: "FSH", cat: "TATA_KELOLA", status: "PROSES", ageDays: 15, summary: "Tindak lanjut pengaduan perbaikan meja layanan belum ada kabar", desc: "Sudah dua minggu belum ada kejelasan penanggung jawab bagian umum.", dis: "DAKSA" },
    { code: "PGD-1014", unit: "PUSTIPANDA", cat: "DIGITAL", status: "PROSES", ageDays: 4, summary: "CAPTCHA login AIS tanpa alternatif audio screen reader", desc: "Mahasiswa tunanetra tidak dapat login tanpa bantuan orang lain.", dis: "TUNANETRA" },
    { code: "PGD-1013", unit: "PUSTIPANDA", cat: "DIGITAL", status: "DITANGANI", ageDays: 6, summary: "Tombol unggah tugas e-Semesta terlewat pembaca layar", desc: "Elemen input upload tidak memiliki label teks ARIA.", dis: "TUNANETRA" },
    { code: "PGD-1012", unit: "PUSTIPANDA", cat: "DIGITAL", status: "PROSES", ageDays: 2, summary: "TalkBack gagal membaca tabel jadwal kuliah AIS", desc: "Struktur tabel jadwal di ponsel tidak memiliki header kolom.", dis: "TUNANETRA" },
    { code: "PGD-1011", unit: "REKTORAT", cat: "FISIK", status: "DITANGANI", ageDays: 11, summary: "Lift Gedung Administrasi belum memiliki informasi suara", desc: "Lift utama belum menyebut lantai saat pintu terbuka.", dis: "TUNANETRA" },
    { code: "PGD-1010", unit: "REKTORAT", cat: "FISIK", status: "PROSES", ageDays: 7, summary: "Meja ruang layanan terpadu belum ramah kursi roda", desc: "Ketinggian meja loket pusat terlalu tinggi untuk pengguna kursi roda.", dis: "DAKSA" },
    { code: "PGD-1009", unit: "FITK", cat: "AKADEMIK", status: "DITANGANI", ageDays: 5, summary: "Materi perkuliahan PDF gambar tidak aksesibel screen reader", desc: "Dosen mengunggah hasil foto buku tanpa format teks.", dis: "TUNANETRA" },
    { code: "PGD-1008", unit: "FITK", cat: "DIGITAL", status: "PROSES", ageDays: 9, summary: "Banner pengumuman website FITK tanpa alt text", desc: "Gambar jadwal seminar di website fakultas tanpa teks alternatif.", dis: "TUNANETRA" },
    { code: "PGD-1007", unit: "FITK", cat: "KOMUNIKASI", status: "DITANGANI", ageDays: 4, summary: "Seminar akademik belum menyediakan juru bahasa isyarat", desc: "Mahasiswa tunarungu kesulitan mengikuti pemaparan narasumber.", dis: "TUNARUNGU" },
    { code: "PGD-1006", unit: "FST", cat: "DIGITAL", status: "PROSES", ageDays: 3, summary: "Kontras warna menu portal praktikum FST rendah", desc: "Teks tombol menu sulit terbaca oleh mahasiswa low vision.", dis: "TUNANETRA" },
    { code: "PGD-1005", unit: "FST", cat: "AKADEMIK", status: "DITANGANI", ageDays: 5, summary: "Modul praktikum belum mendukung screen reader", desc: "Gambar diagram rangkaian praktikum tidak disertai deskripsi teks.", dis: "TUNANETRA" },
    { code: "PGD-1004", unit: "FDIKOM", cat: "KOMUNIKASI", status: "PROSES", ageDays: 6, summary: "Panggilan antrean ruang layanan tanpa layar visual", desc: "Mahasiswa tunarungu terlewat antrean karena hanya panggilan suara.", dis: "TUNARUNGU" },
    { code: "PGD-1003", unit: "FDIKOM", cat: "DIGITAL", status: "DITANGANI", ageDays: 2, summary: "Video kuliah daring belum memiliki subtitle otomatis", desc: "Rekaman materi perkuliahan tanpa takarir bahasa Indonesia.", dis: "TUNARUNGU" },
    { code: "PGD-1002", unit: "FEB", cat: "FISIK", status: "PROSES", ageDays: 8, summary: "Guiding block koridor FEB terputus di selasar", desc: "Ubin pemandu tertutup pot tanaman dan terputus sebelum pintu.", dis: "TUNANETRA" },
    { code: "PGD-1001", unit: "FISIP", cat: "TATA_KELOLA", status: "DITANGANI", ageDays: 7, summary: "Prosedur permohonan relawan pendamping ujian belum jelas", desc: "Alur pengajuan pendamping antara prodi dan PLD membingungkan.", dis: "NEURODIVERGEN" },
    { code: "PGD-1000", unit: "FPSI", cat: "AKADEMIK", status: "PROSES", ageDays: 4, summary: "Ruang ujian tenang untuk mahasiswa neurodivergen belum siap", desc: "Ruang ujian reguler terlalu bising menjelang pekan UAS.", dis: "NEURODIVERGEN" },
    { code: "PGD-0999", unit: "FU", cat: "KOMUNIKASI", status: "DITANGANI", ageDays: 3, summary: "Petugas belum memahami kebutuhan pendampingan pengguna", desc: "Staf loket belum terbiasa melayani permohonan format materi khusus.", dis: "LAINNYA" },
  ];

  const channels = ["Portal Web", "WhatsApp PLD", "Loket Layanan", "Email Akademik"];
  const complaints: DemoComplaint[] = [];

  for (const ab of activeBlueprints) {
    const createdAt = daysAgo(now, ab.ageDays, rand);
    const ai = classifyComplaint(`${ab.summary}. ${ab.desc}`, ab.ageDays);
    const u = unitByCode.get(ab.unit)!;
    const updates: DemoComplaint["updates"] = [
      { id: `upd-${ab.code}-1`, status: "PROSES", note: "Tiket diterima sistem dan diklasifikasikan otomatis untuk diteruskan ke unit terkait.", actor: "Sistem & Admin PLD", createdAt },
    ];
    if (ab.status === "DITANGANI") {
      updates.unshift({
        id: `upd-${ab.code}-2`,
        status: "DITANGANI",
        note: "Unit terkait telah meninjau kendala dan menjadwalkan tindak lanjut perbaikan.",
        actor: `Koordinator Inklusif ${ab.unit}`,
        createdAt: daysAgo(now, Math.max(1, ab.ageDays - 2), rand),
      });
    }
    const reporterEmail =
      ab.code === "PGD-1020" || ab.code === "PGD-1018" || ab.code === "PGD-1019"
        ? "mahasiswa@uinjkt.ac.id"
        : undefined;
    complaints.push({
      id: `comp-${ab.code}`,
      ticketCode: ab.code,
      summary: ab.summary,
      description: ab.desc,
      category: ab.cat,
      urgency: ai.urgency,
      status: ab.status,
      channel: pick(channels, rand),
      reporterEmail,
      disabilityType: ab.dis,
      unitId: u.id,
      unitCode: u.code,
      unitShortName: u.shortName,
      createdAt,
      resolvedAt: null,
      aiCategory: ai.category,
      aiUrgency: ai.urgency,
      aiConfidence: ai.confidence,
      updates,
    });
  }

  const templates: Record<ComplaintCategoryKey, { summary: string; description: string; dis: DisabilityKey }[]> = {
    DIGITAL: [
      { summary: "Menu AIS tidak terbaca screen reader", description: "Menu navigasi pengisian KRS pada portal AIS tidak memiliki label ARIA.", dis: "TUNANETRA" },
      { summary: "Dokumen PDF materi berbasis gambar tanpa teks alternatif", description: "Modul perkuliahan diunggah sebagai file PDF scan tanpa OCR.", dis: "TUNANETRA" },
      { summary: "Tombol unggah tugas e-Semesta tidak bisa diakses keyboard", description: "Fokus keyboard Tab melompati tombol unggah berkas tugas.", dis: "TUNANETRA" },
      { summary: "CAPTCHA login portal akademik tanpa alternatif audio", description: "Verifikasi gambar CAPTCHA tidak menyediakan opsi suara.", dis: "TUNANETRA" },
    ],
    FISIK: [
      { summary: "Akses ramp terhalang parkir motor", description: "Jalur landai menuju lobi utama gedung terhalang sepeda motor.", dis: "DAKSA" },
      { summary: "Lift belum memiliki informasi suara penyebut lantai", description: "Modul audio penyebut lantai pada lift belum berfungsi.", dis: "TUNANETRA" },
      { summary: "Toilet aksesibel lantai dasar sering terkunci", description: "Kamar mandi khusus disabilitas terkunci dan kunci tidak tersedia.", dis: "DAKSA" },
      { summary: "Guiding block di koridor penghubung terputus", description: "Ubin pemandu jalur tunanetra terputus di area tangga utama.", dis: "TUNANETRA" },
    ],
    AKADEMIK: [
      { summary: "Video perkuliahan daring tanpa subtitle atau transkrip", description: "Rekaman kuliah asinkron belum disertai takarir.", dis: "TUNARUNGU" },
      { summary: "Permohonan perpanjangan waktu ujian belum diakomodasi", description: "Pengawas belum menerima surat instruksi perpanjangan waktu 25%.", dis: "NEURODIVERGEN" },
      { summary: "Materi perkuliahan tidak tersedia dalam format teks aksesibel", description: "Slide kuliah berisi gambar bagan tanpa file Word pendamping.", dis: "TUNANETRA" },
    ],
    KOMUNIKASI: [
      { summary: "Petugas belum memahami kebutuhan komunikasi pengguna", description: "Staf loket berbicara cepat sehingga gerak bibir sulit dibaca.", dis: "TUNARUNGU" },
      { summary: "Tidak tersedia juru bahasa isyarat saat seminar fakultas", description: "Acara seminar akademik belum menghadirkan juru bahasa isyarat.", dis: "TUNARUNGU" },
      { summary: "Panggilan antrean loket hanya berupa suara tanpa layar teks", description: "Nomor antrean hanya dipanggil lewat pengeras suara.", dis: "TUNARUNGU" },
    ],
    TATA_KELOLA: [
      { summary: "Prosedur permohonan pendampingan ujian belum jelas", description: "Alur pengajuan relawan pendamping antara prodi dan PLD belum seragam.", dis: "LAINNYA" },
      { summary: "Tindak lanjut pengaduan belum ada kabar perkembangan", description: "Tiket perbaikan fasilitas belum ada pembaruan status.", dis: "DAKSA" },
    ],
  };

  const monthlyCounts = [
    { monthsAgo: 11, digital: 3, other: 7 }, { monthsAgo: 10, digital: 3, other: 8 },
    { monthsAgo: 9, digital: 4, other: 7 }, { monthsAgo: 8, digital: 4, other: 8 },
    { monthsAgo: 7, digital: 4, other: 8 }, { monthsAgo: 6, digital: 5, other: 8 },
    { monthsAgo: 5, digital: 5, other: 8 }, { monthsAgo: 4, digital: 5, other: 8 },
    { monthsAgo: 3, digital: 5, other: 7 }, { monthsAgo: 2, digital: 5, other: 7 },
    { monthsAgo: 1, digital: 7, other: 7 }, { monthsAgo: 0, digital: 5, other: 9 },
  ];
  const nonDigital: ComplaintCategoryKey[] = ["FISIK", "AKADEMIK", "KOMUNIKASI", "TATA_KELOLA"];
  const weightedUnits = ["FSH", "FSH", "FITK", "FITK", "FST", "FST", "PUSTIPANDA", "FDIKOM", "FEB", "FISIP", "FPSI", "FU", "REKTORAT", "PLD", "PERPUS"];
  let ticketNum = 998;

  for (const bucket of monthlyCounts) {
    const items: ComplaintCategoryKey[] = [
      ...Array(bucket.digital).fill("DIGITAL"),
      ...Array(bucket.other).fill(null).map(() => pick(nonDigital, rand)),
    ];
    for (let i = 0; i < items.length; i++) {
      const cat = items[i];
      const tpl = bucket.monthsAgo === 0 && cat === "DIGITAL" && i < 4 ? templates.DIGITAL[i % 4] : pick(templates[cat], rand);
      const dayOffset = bucket.monthsAgo * 30 + 2 + Math.floor(rand() * (bucket.monthsAgo === 0 ? 24 : 27));
      const createdAt = daysAgo(now, dayOffset, rand);
      const resolvedAt = new Date(createdAt.getTime() + pick([1, 2, 3, 3, 4, 4, 5], rand) * 86400000);
      const uCode = cat === "DIGITAL" && rand() > 0.5 ? pick(["PUSTIPANDA", "FSH", "FITK", "FST"], rand) : pick(weightedUnits, rand);
      const u = unitByCode.get(uCode)!;
      const ai = classifyComplaint(`${tpl.summary}. ${tpl.description}`, 0);
      const ticketCode = `PGD-${String(ticketNum--).padStart(4, "0")}`;

      complaints.push({
        id: `comp-${ticketCode}`,
        ticketCode,
        summary: tpl.summary,
        description: tpl.description,
        category: cat,
        urgency: ai.urgency,
        status: "SELESAI",
        channel: pick(channels, rand),
        disabilityType: tpl.dis,
        unitId: u.id,
        unitCode: u.code,
        unitShortName: u.shortName,
        createdAt,
        resolvedAt,
        aiCategory: ai.category,
        aiUrgency: ai.urgency,
        aiConfidence: ai.confidence,
        updates: [
          {
            id: `upd-${ticketCode}`,
            status: "SELESAI",
            note: "Perbaikan dan koordinasi telah dilaksanakan serta dikonfirmasi kepada pelapor.",
            actor: `Tim Layanan ${uCode}`,
            createdAt: resolvedAt,
          },
        ],
      });
    }
  }

  const posComments = [
    "Pendampingan dosen dan teman sangat membantu selama perkuliahan.",
    "Layanan Perpustakaan Digital sudah nyaman digunakan dengan screen reader.",
    "Petugas PLD sangat responsif saat pengajuan relawan pendamping ujian.",
    "Akses digital sudah membaik, tetapi masih ada dokumen PDF yang tidak terbaca.",
  ];
  const critComments = [
    "Lift sebaiknya memiliki informasi suara untuk penanda lantai.",
    "Masih banyak file pengumuman berupa gambar JPG tanpa teks alternatif.",
    "Akses ramp di gedung fakultas sering terhalang kendaraan parkir.",
    "Petugas front office masih perlu pelatihan komunikasi dengan tunarungu.",
  ];
  const unitSatBias: Record<string, number> = {
    PERPUS: 8, PLD: 6, REKTORAT: 4, FST: 2, FPSI: 2, FEB: 1,
    FDIKOM: 0, FISIP: 0, PUSTIPANDA: -2, FU: -2, FITK: -3, FSH: -12,
  };
  const allUnitCodes = UNITS_META.map((u) => u.code);
  const surveys: DemoSurvey[] = [];
  let survId = 1;
  for (let m = 11; m >= 0; m--) {
    const countInMonth = 26 + (m % 2);
    const trend = (11 - m) * 0.45;
    for (let j = 0; j < countInMonth; j++) {
      const uCode = pick(allUnitCodes, rand);
      const u = unitByCode.get(uCode)!;
      const bias = unitSatBias[uCode] ?? 0;
      const fisik = clamp(76 + bias + trend + (rand() * 10 - 5), 52, 98);
      const digital = clamp(74 + bias + trend + (rand() * 10 - 5), 50, 98);
      const petugas = clamp(86 + bias * 0.6 + trend * 0.8 + (rand() * 8 - 4), 60, 99);
      const akademik = clamp(83 + bias * 0.7 + trend * 0.8 + (rand() * 8 - 4), 58, 99);
      const overall = clamp((fisik + digital + petugas + akademik) / 4 + 2, 54, 98);
      surveys.push({
        id: `surv-${survId++}`,
        unitCode: u.code,
        unitShortName: u.shortName,
        disabilityType: pick(DISABILITY_ORDER, rand),
        fisik,
        digital,
        petugas,
        akademik,
        overall,
        comment: rand() > 0.55 ? (overall >= 82 ? pick(posComments, rand) : pick(critComments, rand)) : null,
        submittedAt: daysAgo(now, m * 30 + Math.floor(rand() * 27) + 1, rand),
      });
    }
  }

  const metrics: DemoMetric[] = [];
  for (let m = 11; m >= 0; m--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1, 0, 0, 0, 0);
    const ratio = 0.85 + ((11 - m) / 11) * 0.065;
    for (const meta of UNITS_META) {
      const req = meta.type === "FAKULTAS" ? 18 + Math.floor(rand() * 14) : 14 + Math.floor(rand() * 12);
      const bias = meta.code === "FSH" ? -0.06 : meta.code === "PERPUS" ? 0.04 : 0;
      metrics.push({
        unitCode: meta.code,
        month: monthDate,
        serviceRequests: req,
        onTimeServices: clamp(req * (ratio + bias + (rand() * 0.04 - 0.02)), 1, req),
        assistanceSessions: meta.type === "FAKULTAS" ? 8 + Math.floor(rand() * 16) : 12 + Math.floor(rand() * 18),
      });
    }
  }

  return { units, students, buildings, systems, complaints, surveys, metrics };
}

const globalForDemo = globalThis as unknown as { __demoStore?: DemoStore };

export function getDemoStore(): DemoStore {
  if (!globalForDemo.__demoStore) {
    globalForDemo.__demoStore = buildDemoStore();
  }
  return globalForDemo.__demoStore;
}

export function matchesSearch(text: string, q?: string): boolean {
  if (!q) return true;
  return text.toLowerCase().includes(q.toLowerCase());
}

export function buildDemoAnalyzePayload(filters: DashboardFilters): AnalyzePayload {
  const store = getDemoStore();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
  const compFrom = filters.from < sixMonthsAgo ? filters.from : sixMonthsAgo;

  const units = store.units.filter((u) => !filters.unit || u.code === filters.unit);
  const students = store.students.filter(
    (s) =>
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability)
  );
  const buildings = store.buildings.filter((b) => !filters.unit || b.unitCode === filters.unit);
  const systems = store.systems.filter((s) => !filters.unit || s.unitCode === filters.unit);
  const complaints = store.complaints.filter(
    (c) =>
      c.createdAt >= compFrom &&
      c.createdAt <= filters.to &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (!filters.disability || c.disabilityType === filters.disability) &&
      (!filters.q || matchesSearch(`${c.ticketCode} ${c.summary} ${c.description}`, filters.q))
  );
  const surveys = store.surveys.filter(
    (s) =>
      s.submittedAt >= filters.from &&
      s.submittedAt <= filters.to &&
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability)
  );

  const countsByUnit = new Map<string, { total: number; byType: Record<DisabilityKey, number> }>();
  for (const u of units) {
    countsByUnit.set(u.code, {
      total: 0,
      byType: { TUNANETRA: 0, TUNARUNGU: 0, DAKSA: 0, NEURODIVERGEN: 0, LAINNYA: 0 },
    });
  }
  for (const st of students) {
    const b = countsByUnit.get(st.unitCode);
    if (b) {
      b.total += 1;
      b.byType[st.disabilityType] += 1;
    }
  }

  const physicalAudits: PhysicalAuditInput[] = [];
  for (const b of buildings) {
    const seen = new Set<string>();
    for (const a of b.audits) {
      if (seen.has(a.component)) continue;
      seen.add(a.component);
      physicalAudits.push({
        unitCode: b.unitCode,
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
      unitCode: s.unitCode,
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
      const c = countsByUnit.get(u.code);
      return {
        code: u.code,
        name: u.name,
        shortName: u.shortName,
        type: u.type,
        studentCount: c?.total ?? 0,
        disabilityCounts: c?.byType ?? { TUNANETRA: 0, TUNARUNGU: 0, DAKSA: 0, NEURODIVERGEN: 0, LAINNYA: 0 },
      };
    }),
    complaints: complaints.map((c) => ({
      ticketCode: c.ticketCode,
      summary: c.summary,
      description: c.description,
      category: c.category,
      urgency: c.urgency,
      status: c.status,
      unitCode: c.unitCode,
      disabilityType: c.disabilityType,
      createdAt: c.createdAt.toISOString(),
      resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
    })),
    physicalAudits,
    digitalAudits,
    surveys: surveys.map((s) => ({
      unitCode: s.unitCode,
      fisik: s.fisik,
      digital: s.digital,
      petugas: s.petugas,
      akademik: s.akademik,
      overall: s.overall,
      submittedAt: s.submittedAt.toISOString(),
    })),
  };
}

export function getDemoStudentsData(filters: DashboardFilters) {
  const store = getDemoStore();
  const units = store.units.filter((u) => u.type === "FAKULTAS" && (!filters.unit || u.code === filters.unit));
  const students = store.students.filter(
    (s) =>
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability) &&
      (!filters.q || matchesSearch(`${s.nim} ${s.initials} ${s.programStudi}`, filters.q))
  );

  const byDisMap = new Map<DisabilityKey, number>();
  for (const d of DISABILITY_ORDER) byDisMap.set(d, 0);
  const assistMap = new Map<string, number>();

  for (const s of students) {
    byDisMap.set(s.disabilityType, (byDisMap.get(s.disabilityType) ?? 0) + 1);
    for (const a of s.assistanceTypes) assistMap.set(a, (assistMap.get(a) ?? 0) + 1);
  }

  return {
    totalStudents: students.length,
    totalNeedsAssistance: students.filter((s) => s.needsAssistance).length,
    byDisability: DISABILITY_ORDER.map((key) => {
      const count = byDisMap.get(key) ?? 0;
      return { key, label: DISABILITY_LABELS[key], count, pct: students.length > 0 ? Math.round((count / students.length) * 100) : 0 };
    }),
    facultyRecap: units.map((u) => {
      const uStu = students.filter((s) => s.unitCode === u.code);
      const counts: Record<DisabilityKey, number> = { TUNANETRA: 0, TUNARUNGU: 0, DAKSA: 0, NEURODIVERGEN: 0, LAINNYA: 0 };
      let needAssist = 0;
      for (const st of uStu) {
        counts[st.disabilityType] += 1;
        if (st.needsAssistance) needAssist += 1;
      }
      return { unitCode: u.code, unitName: u.shortName, fullName: u.name, total: uStu.length, ...counts, needsAssistance: needAssist };
    }),
    assistanceSummary: Array.from(assistMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    rows: students.map((s) => ({
      id: s.id,
      nim: s.nim,
      initials: s.initials,
      gender: s.gender,
      unitCode: s.unitCode,
      unitName: s.unitShortName,
      programStudi: s.programStudi,
      cohortYear: s.cohortYear,
      disabilityType: s.disabilityType,
      disabilityLabel: DISABILITY_LABELS[s.disabilityType],
      needsAssistance: s.needsAssistance,
      assistanceTypes: s.assistanceTypes,
      registeredAt: s.registeredAt.toISOString(),
    })),
  };
}

export function getDemoPhysicalAuditData(filters: DashboardFilters) {
  const store = getDemoStore();
  const buildings = store.buildings.filter(
    (b) =>
      (!filters.unit || b.unitCode === filters.unit) &&
      (!filters.q ||
        matchesSearch(b.name, filters.q) ||
        matchesSearch(b.unitName, filters.q) ||
        b.audits.some((a) => matchesSearch(`${a.finding} ${a.recommendation}`, filters.q)))
  );

  const compTotals = new Map<FacilityComponentKey, { sum: number; prevSum: number; count: number }>();
  for (const c of FACILITY_COMPONENT_ORDER) compTotals.set(c, { sum: 0, prevSum: 0, count: 0 });

  const matrix: { building: string; unitCode: string; unitName: string; average: number; prevAverage: number; scores: Record<FacilityComponentKey, number> }[] = [];
  const priorityFixes: { id: string; building: string; unitCode: string; unitName: string; component: FacilityComponentKey; componentLabel: string; score: number; prevScore: number; finding: string; recommendation: string; auditedAt: string; validationStatus: AuditValidationStatus; evidenceRef?: string; validationNote?: string }[] = [];

  for (const b of buildings) {
    const rowScores: Record<FacilityComponentKey, number> = { RAMP: 0, LIFT: 0, TOILET: 0, GUIDING_BLOCK: 0, RUANG_LAYANAN: 0 };
    let latestSum = 0;
    let prevSum = 0;
    let compCount = 0;
    for (const comp of FACILITY_COMPONENT_ORDER) {
      const list = b.audits.filter((a) => a.component === comp);
      const latest = list[0];
      const prev = list[1];
      if (!latest) continue;
      rowScores[comp] = latest.score;
      latestSum += latest.score;
      prevSum += prev ? prev.score : latest.score;
      compCount += 1;
      const agg = compTotals.get(comp)!;
      agg.sum += latest.score;
      agg.prevSum += prev ? prev.score : latest.score;
      agg.count += 1;
      priorityFixes.push({
        id: latest.id,
        building: b.name,
        unitCode: b.unitCode,
        unitName: b.unitShortName,
        component: comp,
        componentLabel: FACILITY_COMPONENT_LABELS[comp],
        score: latest.score,
        prevScore: prev ? prev.score : latest.score,
        finding: latest.finding,
        recommendation: latest.recommendation,
        auditedAt: latest.auditedAt.toISOString(),
        validationStatus: latest.validationStatus ?? "TERVALIDASI",
        evidenceRef: latest.evidenceRef,
        validationNote: latest.validationNote,
      });
    }
    if (compCount > 0) {
      matrix.push({
        building: b.name,
        unitCode: b.unitCode,
        unitName: b.unitShortName,
        average: Math.round(latestSum / compCount),
        prevAverage: Math.round(prevSum / compCount),
        scores: rowScores,
      });
    }
  }

  const componentSummary = FACILITY_COMPONENT_ORDER.map((comp) => {
    const agg = compTotals.get(comp)!;
    const avg = agg.count > 0 ? Math.round(agg.sum / agg.count) : 0;
    const prevAvg = agg.count > 0 ? Math.round(agg.prevSum / agg.count) : 0;
    return { component: comp, label: FACILITY_COMPONENT_LABELS[comp], score: avg, prevScore: prevAvg, delta: avg - prevAvg };
  });

  return {
    overallScore: componentSummary.length > 0 ? Math.round(componentSummary.reduce((s, c) => s + c.score, 0) / componentSummary.length) : 0,
    componentSummary,
    matrix: matrix.sort((a, b) => a.average - b.average),
    priorityFixes: priorityFixes.filter((p) => p.score < 75).sort((a, b) => a.score - b.score),
    allItems: priorityFixes.sort((a, b) => a.score - b.score),
  };
}

export function getDemoDigitalAuditData(filters: DashboardFilters) {
  const store = getDemoStore();
  const rows = store.systems
    .filter(
      (s) =>
        (!filters.unit || s.unitCode === filters.unit) &&
        (!filters.q || matchesSearch(`${s.name} ${s.category} ${s.audits[0]?.findings ?? ""}`, filters.q))
    )
    .map((s) => {
      const latest = s.audits[0];
      const prev = s.audits[1];
      return {
        id: s.id,
        auditId: latest.id,
        name: s.name,
        url: s.url,
        category: s.category,
        unitCode: s.unitCode,
        unitName: s.unitShortName,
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
        validationStatus: latest.validationStatus ?? ("TERVALIDASI" as AuditValidationStatus),
        evidenceRef: latest.evidenceRef,
        validationNote: latest.validationNote,
      };
    })
    .sort((a, b) => a.overall - b.overall);

  return {
    avgOverall: rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.overall, 0) / rows.length) : 0,
    rows,
    keyFindings: rows.map((r) => ({
      system: r.name,
      overall: r.overall,
      findings: r.findings,
      tone: r.overall >= 85 ? ("success" as const) : r.overall >= 70 ? ("warning" as const) : ("danger" as const),
    })),
  };
}

export function getDemoComplaintsAndSatisfactionData(filters: DashboardFilters) {
  const store = getDemoStore();
  const now = new Date();

  const complaints = store.complaints
    .filter(
      (c) =>
        c.createdAt >= filters.from &&
        c.createdAt <= filters.to &&
        (!filters.unit || c.unitCode === filters.unit) &&
        (!filters.disability || c.disabilityType === filters.disability) &&
        (!filters.q || matchesSearch(`${c.ticketCode} ${c.summary} ${c.description}`, filters.q))
    )
    .sort((a, b) => {
      if (a.status !== b.status) return a.status.localeCompare(b.status);
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

  const surveys = store.surveys
    .filter(
      (s) =>
        s.submittedAt >= filters.from &&
        s.submittedAt <= filters.to &&
        (!filters.unit || s.unitCode === filters.unit) &&
        (!filters.disability || s.disabilityType === filters.disability)
    )
    .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());

  const statusCounts = { PROSES: 0, DITANGANI: 0, SELESAI: 0 };
  for (const c of complaints) statusCounts[c.status] += 1;

  const tickets = complaints.map((c) => ({
    id: c.id,
    ticketCode: c.ticketCode,
    summary: c.summary,
    description: c.description,
    category: c.category,
    categoryLabel: COMPLAINT_CATEGORY_LABELS[c.category],
    urgency: c.urgency,
    urgencyLabel: URGENCY_LABELS[c.urgency],
    status: c.status,
    statusLabel: COMPLAINT_STATUS_LABELS[c.status],
    channel: c.channel,
    unitCode: c.unitCode,
    unitName: c.unitShortName,
    disabilityType: c.disabilityType,
    disabilityLabel: c.disabilityType ? DISABILITY_LABELS[c.disabilityType] : "Umum",
    ageDays:
      c.status === "SELESAI" && c.resolvedAt
        ? Math.max(1, Math.round((c.resolvedAt.getTime() - c.createdAt.getTime()) / 86400000))
        : formatAgeDays(c.createdAt, now),
    aiCategory: c.aiCategory,
    aiUrgency: c.aiUrgency,
    aiConfidence: c.aiConfidence,
    createdAt: c.createdAt.toISOString(),
    resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
    updates: c.updates.map((u) => ({
      id: u.id,
      status: u.status,
      note: u.note,
      actor: u.actor,
      createdAt: u.createdAt.toISOString(),
    })),
  }));

  const avg = (arr: number[]) => (arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const monthMap = new Map<string, { label: string; scores: number[] }>();
  for (const s of surveys) {
    const k = `${s.submittedAt.getFullYear()}-${String(s.submittedAt.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap.has(k)) monthMap.set(k, { label: formatMonthShort(s.submittedAt), scores: [] });
    monthMap.get(k)?.scores.push(s.overall);
  }

  return {
    statusCounts,
    totalTickets: tickets.length,
    tickets,
    satisfaction: {
      respondentCount: surveys.length,
      overall: avg(surveys.map((s) => s.overall)),
      aspects: [
        { key: "fisik", label: "Fasilitas Fisik", score: avg(surveys.map((s) => s.fisik)) },
        { key: "digital", label: "Layanan Digital", score: avg(surveys.map((s) => s.digital)) },
        { key: "petugas", label: "Respons Petugas", score: avg(surveys.map((s) => s.petugas)) },
        { key: "akademik", label: "Dukungan Akademik", score: avg(surveys.map((s) => s.akademik)) },
      ],
      trend: Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, v]) => ({ month: v.label, indeks: avg(v.scores), responden: v.scores.length })),
      comments: surveys
        .filter((s) => s.comment && s.comment.trim().length > 0)
        .slice(0, 8)
        .map((s) => ({
          id: s.id,
          unitName: s.unitShortName,
          disabilityLabel: DISABILITY_LABELS[s.disabilityType],
          overall: s.overall,
          comment: s.comment!,
          submittedAt: s.submittedAt.toISOString(),
        })),
    },
  };
}

export function createDemoComplaint(input: {
  summary: string;
  description: string;
  unitCode: string;
  category?: ComplaintCategoryKey;
  urgency?: UrgencyKey;
  disabilityType?: DisabilityKey | null;
  channel: string;
  reporterEmail?: string;
  actorName?: string;
}) {
  const store = getDemoStore();
  const unit = store.units.find((u) => u.code === input.unitCode);
  if (!unit) return null;

  const ai = classifyComplaint(`${input.summary}. ${input.description}`, 0);
  const maxNum = store.complaints.reduce((max, c) => {
    const n = parseInt(c.ticketCode.match(/\d+/)?.[0] ?? "1021", 10);
    return n > max ? n : max;
  }, 1021);
  const ticketCode = `PGD-${String(maxNum + 1).padStart(4, "0")}`;
  const now = new Date();

  const created: DemoComplaint = {
    id: `comp-${ticketCode}`,
    ticketCode,
    summary: input.summary.trim(),
    description: input.description.trim(),
    category: input.category ?? ai.category,
    urgency: input.urgency ?? ai.urgency,
    status: "PROSES",
    channel: input.channel,
    reporterEmail: input.reporterEmail,
    disabilityType: input.disabilityType ?? null,
    unitId: unit.id,
    unitCode: unit.code,
    unitShortName: unit.shortName,
    createdAt: now,
    resolvedAt: null,
    aiCategory: ai.category,
    aiUrgency: ai.urgency,
    aiConfidence: ai.confidence,
    updates: [
      {
        id: `upd-${ticketCode}-1`,
        status: "PROSES",
        note: `Tiket dibuat melalui ${input.channel}. Klasifikasi AI: ${ai.category} (${Math.round(ai.confidence * 100)}%).`,
        actor: input.actorName ?? "Operator Layanan Inklusif",
        createdAt: now,
      },
    ],
  };

  store.complaints.unshift(created);
  const { reporterEmail: _omitted, ...safeCreated } = created;
  void _omitted;
  return {
    ticket: {
      ...safeCreated,
      unit: { code: unit.code, shortName: unit.shortName },
    },
    aiSuggestion: ai,
  };
}

export function getDemoComplaintMeta(id: string) {
  const store = getDemoStore();
  return store.complaints.find((c) => c.id === id) ?? null;
}

export function getDemoComplaintsByReporter(reporterEmail: string) {
  const store = getDemoStore();
  const now = new Date();
  return store.complaints
    .filter((c) => c.reporterEmail === reporterEmail)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((c) => ({
      id: c.id,
      ticketCode: c.ticketCode,
      summary: c.summary,
      description: c.description,
      category: c.category,
      categoryLabel: COMPLAINT_CATEGORY_LABELS[c.category],
      urgency: c.urgency,
      urgencyLabel: URGENCY_LABELS[c.urgency],
      status: c.status,
      statusLabel: COMPLAINT_STATUS_LABELS[c.status],
      channel: c.channel,
      unitCode: c.unitCode,
      unitName: c.unitShortName,
      disabilityType: c.disabilityType,
      disabilityLabel: c.disabilityType ? DISABILITY_LABELS[c.disabilityType] : "Umum",
      ageDays:
        c.status === "SELESAI" && c.resolvedAt
          ? Math.max(1, Math.round((c.resolvedAt.getTime() - c.createdAt.getTime()) / 86400000))
          : formatAgeDays(c.createdAt, now),
      aiCategory: c.aiCategory,
      aiUrgency: c.aiUrgency,
      aiConfidence: c.aiConfidence,
      createdAt: c.createdAt.toISOString(),
      resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      updates: c.updates.map((u) => ({
        id: u.id,
        status: u.status,
        note: u.note,
        actor: u.actor,
        createdAt: u.createdAt.toISOString(),
      })),
    }));
}

export function createDemoSurvey(input: {
  unitCode: string;
  disabilityType: DisabilityKey;
  fisik: number;
  digital: number;
  petugas: number;
  akademik: number;
  comment?: string;
}) {
  const store = getDemoStore();
  const unit = store.units.find((u) => u.code === input.unitCode);
  if (!unit) return null;

  const overall = Math.round(
    (input.fisik + input.digital + input.petugas + input.akademik) / 4
  );
  const created: DemoSurvey = {
    id: `srv-live-${Date.now()}`,
    unitCode: unit.code,
    unitShortName: unit.shortName,
    disabilityType: input.disabilityType,
    fisik: input.fisik,
    digital: input.digital,
    petugas: input.petugas,
    akademik: input.akademik,
    overall,
    comment: input.comment?.trim() ? input.comment.trim() : null,
    submittedAt: new Date(),
  };

  store.surveys.unshift(created);
  return {
    ...created,
    submittedAt: created.submittedAt.toISOString(),
  };
}

export function updateDemoComplaint(
  id: string,
  input: {
    status: ComplaintStatusKey;
    note: string;
    actor: string;
    escalate?: boolean;
    category?: ComplaintCategoryKey;
    urgency?: UrgencyKey;
    evidenceRef?: string;
  }
) {
  const store = getDemoStore();
  const target = store.complaints.find((c) => c.id === id);
  if (!target) return null;

  const now = new Date();
  target.status = input.status;
  target.resolvedAt = input.status === "SELESAI" ? now : null;
  if (input.category) {
    target.category = input.category;
  }
  if (input.urgency) {
    target.urgency = input.urgency;
  }
  if (input.escalate) {
    target.urgency = "TINGGI";
  }
  const cleanEvidence = input.evidenceRef?.trim();
  const parts: string[] = [];
  if (input.escalate) parts.push("[ESKALASI]");
  parts.push(input.note.trim());
  if (cleanEvidence) parts.push(`[Bukti Tindak Lanjut: ${cleanEvidence}]`);
  const cleanNote = parts.join(" ");

  target.updates.unshift({
    id: `upd-${target.ticketCode}-${target.updates.length + 1}`,
    status: input.status,
    note: cleanNote,
    actor: input.actor.trim(),
    createdAt: now,
  });

  const { reporterEmail: _omitted, ...safeTarget } = target;
  void _omitted;
  return {
    ...safeTarget,
    unit: { code: target.unitCode, shortName: target.unitShortName },
  };
}

export function getDemoBuildingsList() {
  const store = getDemoStore();
  return store.buildings.map((b) => ({
    id: b.id,
    name: b.name,
    unitCode: b.unitCode,
    unitName: b.unitShortName,
  }));
}

export function getDemoDigitalSystemsList() {
  const store = getDemoStore();
  return store.systems.map((s) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    category: s.category,
    unitCode: s.unitCode,
    unitName: s.unitShortName,
  }));
}

export function createDemoPhysicalAudit(input: {
  buildingId: string;
  component: FacilityComponentKey;
  score: number;
  finding: string;
  recommendation: string;
  auditor: string;
  validationStatus?: AuditValidationStatus;
  evidenceRef?: string;
}) {
  const store = getDemoStore();
  const building = store.buildings.find((b) => b.id === input.buildingId);
  if (!building) return null;

  const audit = {
    id: `pa-live-${Date.now()}`,
    component: input.component,
    score: input.score,
    finding: input.finding.trim(),
    recommendation: input.recommendation.trim(),
    auditedAt: new Date(),
    auditor: input.auditor.trim(),
    validationStatus: input.validationStatus ?? ("TERVALIDASI" as AuditValidationStatus),
    evidenceRef: input.evidenceRef?.trim() || undefined,
  };
  building.audits.unshift(audit);

  return {
    ...audit,
    building: building.name,
    unitCode: building.unitCode,
    unitName: building.unitShortName,
    auditedAt: audit.auditedAt.toISOString(),
  };
}

export function createDemoDigitalAudit(input: {
  systemId: string;
  screenReader: number;
  keyboard: number;
  headingStructure: number;
  altText: number;
  colorContrast: number;
  findings: string;
  auditor: string;
  updatedUrl?: string;
  validationStatus?: AuditValidationStatus;
  evidenceRef?: string;
}) {
  const store = getDemoStore();
  const sys = store.systems.find((s) => s.id === input.systemId);
  if (!sys) return null;

  if (input.updatedUrl && input.updatedUrl.trim()) {
    sys.url = input.updatedUrl.trim();
  }

  const overall = Math.round(
    (input.screenReader +
      input.keyboard +
      input.headingStructure +
      input.altText +
      input.colorContrast) /
      5
  );
  const audit = {
    id: `da-live-${Date.now()}`,
    screenReader: input.screenReader,
    keyboard: input.keyboard,
    headingStructure: input.headingStructure,
    altText: input.altText,
    colorContrast: input.colorContrast,
    overall,
    findings: input.findings.trim(),
    auditedAt: new Date(),
    auditor: input.auditor.trim(),
    validationStatus: input.validationStatus ?? ("TERVALIDASI" as AuditValidationStatus),
    evidenceRef: input.evidenceRef?.trim() || undefined,
  };
  sys.audits.unshift(audit);

  return {
    ...audit,
    systemName: sys.name,
    unitCode: sys.unitCode,
    unitName: sys.unitShortName,
    auditedAt: audit.auditedAt.toISOString(),
  };
}

export function validateDemoAudit(input: {
  type: "physical" | "digital";
  auditId: string;
  status: "TERVALIDASI" | "PERLU_REVISI";
  note: string;
  actor: string;
}) {
  const store = getDemoStore();
  if (input.type === "physical") {
    for (const b of store.buildings) {
      const target = b.audits.find((a) => a.id === input.auditId);
      if (target) {
        target.validationStatus = input.status;
        target.validationNote = `${input.note.trim()} — ${input.actor}`;
        return {
          id: target.id,
          type: "physical" as const,
          label: `${b.name} (${FACILITY_COMPONENT_LABELS[target.component]})`,
          unitCode: b.unitCode,
          validationStatus: target.validationStatus,
          validationNote: target.validationNote,
        };
      }
    }
    return null;
  }

  for (const s of store.systems) {
    const target = s.audits.find((a) => a.id === input.auditId);
    if (target) {
      target.validationStatus = input.status;
      target.validationNote = `${input.note.trim()} — ${input.actor}`;
      return {
        id: target.id,
        type: "digital" as const,
        label: s.name,
        unitCode: s.unitCode,
        validationStatus: target.validationStatus,
        validationNote: target.validationNote,
      };
    }
  }
  return null;
}

export function getDemoUnitsList() {
  const store = getDemoStore();
  return [...store.units]
    .sort((a, b) => a.type.localeCompare(b.type) || a.code.localeCompare(b.code))
    .map((u) => ({
      id: u.id,
      code: u.code,
      name: u.name,
      shortName: u.shortName,
      type: u.type,
    }));
}

export function getDemoOverviewData(filters: DashboardFilters) {
  const store = getDemoStore();
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const students = store.students.filter(
    (s) =>
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability)
  );
  const buildings = store.buildings.filter((b) => !filters.unit || b.unitCode === filters.unit);
  const surveysCurrent = store.surveys.filter(
    (s) =>
      s.submittedAt >= filters.from &&
      s.submittedAt <= filters.to &&
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability)
  );
  const surveysPrev = store.surveys.filter(
    (s) =>
      s.submittedAt >= filters.prevFrom &&
      s.submittedAt <= filters.prevTo &&
      (!filters.unit || s.unitCode === filters.unit) &&
      (!filters.disability || s.disabilityType === filters.disability)
  );
  const activeComplaintsCount = store.complaints.filter(
    (c) =>
      c.status !== "SELESAI" &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (!filters.disability || c.disabilityType === filters.disability) &&
      (!filters.q || matchesSearch(`${c.ticketCode} ${c.summary} ${c.description}`, filters.q))
  ).length;
  const prevOpenCount = store.complaints.filter(
    (c) =>
      c.createdAt >= filters.prevFrom &&
      c.createdAt <= filters.prevTo &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (!filters.disability || c.disabilityType === filters.disability)
  ).length;
  const recentScreenReaderCount = store.complaints.filter(
    (c) =>
      c.createdAt >= thirtyDaysAgo &&
      c.createdAt <= now &&
      c.category === "DIGITAL" &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (matchesSearch(`${c.summary} ${c.description}`, "screen reader") ||
        matchesSearch(c.summary, "alt text") ||
        matchesSearch(c.description, "pembaca layar"))
  ).length;
  const resolvedComplaints = store.complaints.filter(
    (c) =>
      c.status === "SELESAI" &&
      c.resolvedAt !== null &&
      c.createdAt >= filters.from &&
      c.createdAt <= filters.to &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (!filters.disability || c.disabilityType === filters.disability)
  );
  const monthlyMetricsCurrent = store.metrics.filter(
    (m) =>
      m.month >= filters.from &&
      m.month <= filters.to &&
      (!filters.unit || m.unitCode === filters.unit)
  );
  const monthlyMetricsPrev = store.metrics.filter(
    (m) =>
      m.month >= filters.prevFrom &&
      m.month <= filters.prevTo &&
      (!filters.unit || m.unitCode === filters.unit)
  );
  const allComplaintsInPeriod = store.complaints.filter(
    (c) =>
      c.createdAt >= filters.from &&
      c.createdAt <= filters.to &&
      (!filters.unit || c.unitCode === filters.unit) &&
      (!filters.disability || c.disabilityType === filters.disability)
  );

  return {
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
    analyzePayload: buildDemoAnalyzePayload(filters),
  };
}

