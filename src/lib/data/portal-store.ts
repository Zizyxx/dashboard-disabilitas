import type { UserRole } from "../auth/rbac";
import type { DisabilityKey } from "../labels";

export type AssistanceStatusKey =
  | "DIAJUKAN"
  | "DIVERIFIKASI"
  | "PERLU_KLARIFIKASI"
  | "DIPROSES"
  | "MENUNGGU_SUMBER_DAYA"
  | "SELESAI";

export const ASSISTANCE_STATUS_LABELS: Record<AssistanceStatusKey, string> = {
  DIAJUKAN: "Diajukan",
  DIVERIFIKASI: "Diverifikasi",
  PERLU_KLARIFIKASI: "Perlu Klarifikasi",
  DIPROSES: "Diproses",
  MENUNGGU_SUMBER_DAYA: "Menunggu Sumber Daya",
  SELESAI: "Selesai",
};

export interface AssistanceRequestItem {
  id: string;
  requestCode: string;
  requesterEmail: string;
  requesterName: string;
  unitCode: string;
  unitName: string;
  disabilityType: DisabilityKey;
  assistanceType: string;
  scheduleNote: string;
  description: string;
  status: AssistanceStatusKey;
  assignedUnit: string;
  staffNote: string;
  clarificationRequest?: string;
  clarificationReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DosenSupportRecord {
  id: string;
  lecturerEmail: string;
  lecturerName: string;
  unitCode: string;
  unitName: string;
  courseName: string;
  accommodationType: string;
  studentCount: number;
  status: "AKTIF" | "MENUNGGU_FASILITASI_PLD" | "SELESAI";
  needsPldFacilitation?: boolean;
  pldResponse?: string;
  notes: string;
  createdAt: string;
}

export interface IntegrationConnectorItem {
  id: string;
  name: string;
  sourceSystem: string;
  owner: string;
  authStatus: "TEROTORISASI" | "PERLU_TINJAUAN";
  validationStatus: "VALID" | "PERINGATAN";
  anomalyCount: number;
  approvalStatus: "DISETUJUI" | "MENUNGGU_PERSETUJUAN";
  recordsSynced: number;
  lastSyncedAt: string;
  notes: string;
}

export interface IntegrationRunLog {
  id: string;
  connectorId: string;
  connectorName: string;
  actor: string;
  status: "SUKSES" | "PERINGATAN";
  processedRecords: number;
  rejectedRecords: number;
  summary: string;
  executedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientEmail?: string;
  recipientRole?: UserRole;
  title: string;
  message: string;
  linkHref?: string;
  read: boolean;
  createdAt: string;
}

export interface DisabilityProfileItem {
  id: string;
  userEmail: string;
  studentName: string;
  nim: string;
  unitCode: string;
  unitName: string;
  disabilityType: DisabilityKey;
  accessPreferences: string;
  verificationStatus: "TERVERIFIKASI" | "MENUNGGU_VERIFIKASI";
  verifiedBy?: string;
  updatedAt: string;
}

export type DecisionStatusKey = "DITETAPKAN" | "DALAM_PELAKSANAAN" | "SELESAI";

export const DECISION_STATUS_LABELS: Record<DecisionStatusKey, string> = {
  DITETAPKAN: "Ditetapkan",
  DALAM_PELAKSANAAN: "Dalam Pelaksanaan",
  SELESAI: "Selesai",
};

export interface ImprovementDecisionItem {
  id: string;
  decisionCode: string;
  insightId?: string;
  insightTitle: string;
  priority: "Tinggi" | "Sedang" | "Rendah";
  picUnit: string;
  directive: string;
  status: DecisionStatusKey;
  decidedBy: string;
  progressNote: string;
  createdAt: string;
  updatedAt: string;
}

interface PortalStoreState {
  assistanceRequests: AssistanceRequestItem[];
  dosenSupports: DosenSupportRecord[];
  connectors: IntegrationConnectorItem[];
  syncLogs: IntegrationRunLog[];
  notifications: NotificationItem[];
  disabilityProfiles: DisabilityProfileItem[];
  reviewedInsightIds: string[];
  decisions: ImprovementDecisionItem[];
}

const g = globalThis as unknown as { __portalStore?: PortalStoreState };

function daysBefore(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function createInitialPortalStore(): PortalStoreState {
  return {
    assistanceRequests: [
      {
        id: "bnt-0004",
        requestCode: "BNT-0004",
        requesterEmail: "mahasiswa@uinjkt.ac.id",
        requesterName: "Aulia Rahmawati (MHS-0102)",
        unitCode: "FSH",
        unitName: "FSH",
        disabilityType: "TUNANETRA",
        assistanceType: "Konversi Materi Kuliah ke Format Screen Reader",
        scheduleNote: "Perkuliahan Semester Ganjil — Mata Kuliah Hukum Tata Negara",
        description:
          "Mohon bantuan konversi 4 modul PDF scan mata kuliah Hukum Tata Negara ke format DOCX/PDF berteks agar dapat dibaca NVDA.",
        status: "DIPROSES",
        assignedUnit: "PLD & Tim Kurikulum FSH",
        staffNote:
          "Profil telah diverifikasi. Tim PLD sedang melakukan OCR dan penataan heading dokumen.",
        createdAt: daysBefore(3),
        updatedAt: daysBefore(1),
      },
      {
        id: "bnt-0003",
        requestCode: "BNT-0003",
        requesterEmail: "mahasiswa@uinjkt.ac.id",
        requesterName: "Aulia Rahmawati (MHS-0102)",
        unitCode: "FSH",
        unitName: "FSH",
        disabilityType: "TUNANETRA",
        assistanceType: "Relawan Pendamping Ujian (UAS)",
        scheduleNote: "Pekan UAS minggu depan, ruang ujian lantai 2",
        description:
          "Membutuhkan relawan pembaca soal dan pendamping teknis perangkat screen reader selama ujian tengah/akhir semester.",
        status: "DIVERIFIKASI",
        assignedUnit: "Koordinator Relawan PLD",
        staffNote:
          "Jadwal ujian dan surat pengantar prodi sudah lengkap. Menunggu penugasan relawan.",
        createdAt: daysBefore(6),
        updatedAt: daysBefore(2),
      },
      {
        id: "bnt-0002",
        requestCode: "BNT-0002",
        requesterEmail: "mhs.0108@uinjkt.ac.id",
        requesterName: "Rizky Pratama (MHS-0108)",
        unitCode: "FITK",
        unitName: "FITK",
        disabilityType: "TUNARUNGU",
        assistanceType: "Juru Bahasa Isyarat (JBI)",
        scheduleNote: "Seminar Proposal Skripsi Kamis pukul 10.00 WIB",
        description:
          "Permohonan penugasan juru bahasa isyarat BISINDO untuk sesi seminar proposal mahasiswa.",
        status: "MENUNGGU_SUMBER_DAYA",
        assignedUnit: "Unit Layanan JBI PLD",
        staffNote:
          "Slot JBI utama bentrok pada jam tersebut; tercatat prioritas untuk dicarikan JBI mitra.",
        createdAt: daysBefore(5),
        updatedAt: daysBefore(1),
      },
      {
        id: "bnt-0001",
        requestCode: "BNT-0001",
        requesterEmail: "mhs.0114@uinjkt.ac.id",
        requesterName: "Nadia Putri (MHS-0114)",
        unitCode: "FST",
        unitName: "FST",
        disabilityType: "NEURODIVERGEN",
        assistanceType: "Perpanjangan Waktu Ujian & Ruang Tenang",
        scheduleNote: "Ujian Praktikum Kimia Dasar",
        description:
          "Pengajuan ruang ujian terpisah dengan stimulus minimal serta tambahan waktu 25%.",
        status: "SELESAI",
        assignedUnit: "Bagian Akademik FST",
        staffNote:
          "Ruang tenang laboratorium dan instruksi pengawas telah ditetapkan serta dilaksanakan.",
        createdAt: daysBefore(14),
        updatedAt: daysBefore(9),
      },
    ],
    dosenSupports: [
      {
        id: "dsn-0004",
        lecturerEmail: "dosen@uinjkt.ac.id",
        lecturerName: "Dr. Hendra Wijaya, M.Ag.",
        unitCode: "FITK",
        unitName: "FITK",
        courseName: "PAI-304 · Metodologi Pembelajaran Inklusif",
        accommodationType: "Slide Berstruktur & Deskripsi Alt-Text Gambar",
        studentCount: 2,
        status: "AKTIF",
        notes:
          "Seluruh salindia minggu 1–8 telah diekspor dengan struktur heading H1/H2 dan teks alternatif untuk grafik.",
        createdAt: daysBefore(2),
      },
      {
        id: "dsn-0003",
        lecturerEmail: "dosen@uinjkt.ac.id",
        lecturerName: "Dr. Hendra Wijaya, M.Ag.",
        unitCode: "FITK",
        unitName: "FITK",
        courseName: "PAI-202 · Psikologi Perkembangan Peserta Didik",
        accommodationType: "Takarir / Transkrip Rekaman Kuliah Daring",
        studentCount: 1,
        status: "AKTIF",
        notes:
          "Menambahkan transkrip teks bahasa Indonesia pada video kuliah asinkron di e-Semesta.",
        createdAt: daysBefore(8),
      },
      {
        id: "dsn-0002",
        lecturerEmail: "dosen@uinjkt.ac.id",
        lecturerName: "Dr. Hendra Wijaya, M.Ag.",
        unitCode: "FITK",
        unitName: "FITK",
        courseName: "PAI-401 · Evaluasi Pendidikan",
        accommodationType: "Perpanjangan Waktu Ujian (+25%)",
        studentCount: 2,
        status: "SELESAI",
        notes:
          "Koordinasi dengan pengawas ruangan untuk memberikan tambahan waktu 20 menit bagi mahasiswa neurodivergen.",
        createdAt: daysBefore(15),
      },
      {
        id: "dsn-0001",
        lecturerEmail: "dosen.fsh@uinjkt.ac.id",
        lecturerName: "Prof. Siti Rahmah, S.H., M.H.",
        unitCode: "FSH",
        unitName: "FSH",
        courseName: "HKM-210 · Hukum Tata Negara",
        accommodationType: "Materi PDF Non-Scan / OCR Ramah NVDA",
        studentCount: 1,
        status: "AKTIF",
        notes:
          "Mengganti bahan bacaan hasil pindaian lama menjadi dokumen DOCX yang terbaca screen reader.",
        createdAt: daysBefore(20),
      },
    ],
    connectors: [
      {
        id: "conn-ais",
        name: "AIS (Academic Information System)",
        sourceSystem: "API Akademik Pusat · PUSTIPANDA",
        owner: "Tim Integrasi AIS",
        authStatus: "TEROTORISASI",
        validationStatus: "VALID",
        anomalyCount: 0,
        approvalStatus: "DISETUJUI",
        recordsSynced: 128,
        lastSyncedAt: daysBefore(1),
        notes:
          "Sinkronisasi data pseudonim mahasiswa penyandang disabilitas dan status registrasi aktif tervalidasi.",
      },
      {
        id: "conn-esemesta",
        name: "e-Semesta (LMS UIN Jakarta)",
        sourceSystem: "LMS & Aksesibilitas Perkuliahan",
        owner: "PUSTIPANDA & LPM",
        authStatus: "TEROTORISASI",
        validationStatus: "PERINGATAN",
        anomalyCount: 3,
        approvalStatus: "MENUNGGU_PERSETUJUAN",
        recordsSynced: 16,
        lastSyncedAt: daysBefore(2),
        notes:
          "Ditemukan 3 berkas materi PDF tanpa teks alt pada unggahan minggu berjalan; menunggu verifikasi anomali & persetujuan dataset.",
      },
      {
        id: "conn-unit-audit",
        name: "Konsolidasi Audit Fisik & Survei Unit",
        sourceSystem: "Form Audit Lapangan Fakultas & PLD",
        owner: "Pengelola Layanan PLD",
        authStatus: "TEROTORISASI",
        validationStatus: "VALID",
        anomalyCount: 0,
        approvalStatus: "DISETUJUI",
        recordsSynced: 438,
        lastSyncedAt: daysBefore(1),
        notes:
          "120 entri audit fisik 5 komponen gedung dan 318 respons survei kepuasan telah teragregasi ke KPI.",
      },
      {
        id: "conn-siakad-unit",
        name: "Portal Akademik Fakultas (Integrasi Eksternal)",
        sourceSystem: "Endpoint Jadwal & Ruang Aksesibel Unit",
        owner: "Tim IT Fakultas & Unit",
        authStatus: "PERLU_TINJAUAN",
        validationStatus: "PERINGATAN",
        anomalyCount: 1,
        approvalStatus: "MENUNGGU_PERSETUJUAN",
        recordsSynced: 0,
        lastSyncedAt: daysBefore(5),
        notes:
          "Akses token endpoint unit belum diotorisasi. Otorisasi diperlukan sebelum sinkronisasi dataset dijalankan.",
      },
    ],
    syncLogs: [
      {
        id: "log-003",
        connectorId: "conn-ais",
        connectorName: "AIS (Academic Information System)",
        actor: "Fajar Nugroho (Tim IT PUSTIPANDA)",
        status: "SUKSES",
        processedRecords: 128,
        rejectedRecords: 0,
        summary: "Normalisasi NIM ke format pseudonim dan validasi fakultas lulus.",
        executedAt: daysBefore(1),
      },
      {
        id: "log-002",
        connectorId: "conn-esemesta",
        connectorName: "e-Semesta (LMS UIN Jakarta)",
        actor: "Sistem Penjadwal Malam",
        status: "PERINGATAN",
        processedRecords: 16,
        rejectedRecords: 1,
        summary: "1 entri audit duplikat dilewati otomatis setelah normalisasi timestamp.",
        executedAt: daysBefore(2),
      },
      {
        id: "log-001",
        connectorId: "conn-unit-audit",
        connectorName: "Konsolidasi Audit Fisik & Survei Unit",
        actor: "Nadia Kusuma (Pengelola PLD/CSSN)",
        status: "SUKSES",
        processedRecords: 438,
        rejectedRecords: 0,
        summary: "Agregasi KPI bulanan & pembaharuan indeks kepuasan selesai.",
        executedAt: daysBefore(3),
      },
    ],
    notifications: [
      {
        id: "notif-004",
        recipientEmail: "mahasiswa@uinjkt.ac.id",
        title: "Tiket PGD-1018 Ditandai Ditangani",
        message:
          "Unit FSH melaporkan perbaikan akses toilet lantai dasar telah dilakukan. Mohon konfirmasi di portal.",
        linkHref: "/portal",
        read: false,
        createdAt: daysBefore(1),
      },
      {
        id: "notif-003",
        recipientEmail: "mahasiswa@uinjkt.ac.id",
        title: "Pengajuan BNT-0004 Sedang Diproses",
        message:
          "Tim PLD sedang mengonversi 4 modul Hukum Tata Negara ke format DOCX/PDF ramah NVDA.",
        linkHref: "/portal",
        read: false,
        createdAt: daysBefore(2),
      },
      {
        id: "notif-002",
        recipientRole: "PENGELOLA",
        title: "2 Profil Disabilitas Menunggu Verifikasi",
        message:
          "Terdapat pembaruan preferensi aksesibilitas mahasiswa baru pada unit FITK dan FST.",
        linkHref: "/students",
        read: false,
        createdAt: daysBefore(1),
      },
      {
        id: "notif-001",
        recipientRole: "PIMPINAN",
        title: "Peringatan Risiko Tinggi Unit FSH",
        message:
          "Skor audit fisik di bawah ambang 70% dan peningkatan aduan screen reader memerlukan arahan kebijakan.",
        linkHref: "/ai-insight",
        read: false,
        createdAt: daysBefore(1),
      },
    ],
    disabilityProfiles: [
      {
        id: "prof-mhs-0102",
        userEmail: "mahasiswa@uinjkt.ac.id",
        studentName: "Aulia Rahmawati (MHS-0102)",
        nim: "MHS-0102",
        unitCode: "FSH",
        unitName: "FSH",
        disabilityType: "TUNANETRA",
        accessPreferences:
          "Pembaca layar NVDA / VoiceOver, dokumen PDF non-scan berteks, kontras tinggi, navigasi keyboard penuh.",
        verificationStatus: "TERVERIFIKASI",
        verifiedBy: "Nadia Kusuma (Pengelola PLD/CSSN)",
        updatedAt: daysBefore(5),
      },
      {
        id: "prof-mhs-0108",
        userEmail: "mhs.0108@uinjkt.ac.id",
        studentName: "Rizky Pratama (MHS-0108)",
        nim: "MHS-0108",
        unitCode: "FITK",
        unitName: "FITK",
        disabilityType: "TUNARUNGU",
        accessPreferences:
          "Juru bahasa isyarat BISINDO untuk seminar, takarir otomatis video perkuliahan, dan tampilan antrean visual.",
        verificationStatus: "MENUNGGU_VERIFIKASI",
        updatedAt: daysBefore(2),
      },
      {
        id: "prof-mhs-0119",
        userEmail: "mhs.0119@uinjkt.ac.id",
        studentName: "Bagas Prakoso (MHS-0119)",
        nim: "MHS-0119",
        unitCode: "FST",
        unitName: "FST",
        disabilityType: "DAKSA",
        accessPreferences:
          "Akses ramp bebas parkir liar, penjadwalan kelas di lantai dasar atau dekat lift berfungsi, serta meja praktikum aksesibel.",
        verificationStatus: "MENUNGGU_VERIFIKASI",
        updatedAt: daysBefore(1),
      },
    ],
    reviewedInsightIds: [],
    decisions: [
      {
        id: "dec-0002",
        decisionCode: "KPT-0002",
        insightTitle: "Perbaikan Ramp Barat & Toilet Aksesibel Gedung FSH",
        priority: "Tinggi",
        picUnit: "Wakil Dekan II FSH & Bagian Umum",
        directive:
          "Pasang pembatas parkir di depan ramp utama dan sediakan kunci akses cepat toilet disabilitas di meja keamanan lobi.",
        status: "DALAM_PELAKSANAAN",
        decidedBy: "Prof. Dr. Ahmad Fauzi (Wakil Rektor)",
        progressNote: "Pembatas jalur ramp sudah dipesan; penjadwalan pemasangan minggu ini.",
        createdAt: daysBefore(7),
        updatedAt: daysBefore(2),
      },
      {
        id: "dec-0001",
        decisionCode: "KPT-0001",
        insightTitle: "Standarisasi Alt-Text & Label ARIA Portal AIS/e-Semesta",
        priority: "Tinggi",
        picUnit: "PUSTIPANDA UIN Jakarta",
        directive:
          "Lakukan audit komponen tombol unggah tugas dan tabel KRS agar memenuhi WCAG 2.1 AA untuk NVDA dan TalkBack.",
        status: "DITETAPKAN",
        decidedBy: "Prof. Dr. Ahmad Fauzi (Wakil Rektor)",
        progressNote: "Menunggu rilis patch front-end PUSTIPANDA.",
        createdAt: daysBefore(3),
        updatedAt: daysBefore(1),
      },
    ],
  };
}

export function getPortalStore(): PortalStoreState {
  if (!g.__portalStore) {
    g.__portalStore = createInitialPortalStore();
  }
  return g.__portalStore;
}

export function getAssistanceRequestMeta(id: string): AssistanceRequestItem | null {
  const store = getPortalStore();
  return store.assistanceRequests.find((item) => item.id === id) ?? null;
}

export function listAssistanceRequests(opts?: {
  requesterEmail?: string;
  unitCode?: string;
}): AssistanceRequestItem[] {
  const store = getPortalStore();
  return store.assistanceRequests
    .filter((item) => {
      if (opts?.requesterEmail && item.requesterEmail !== opts.requesterEmail) {
        return false;
      }
      if (opts?.unitCode && item.unitCode !== opts.unitCode) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createAssistanceRequest(input: {
  requesterEmail: string;
  requesterName: string;
  unitCode: string;
  unitName: string;
  disabilityType: DisabilityKey;
  assistanceType: string;
  scheduleNote: string;
  description: string;
}): AssistanceRequestItem {
  const store = getPortalStore();
  const maxNum = store.assistanceRequests.reduce((acc, item) => {
    const n = parseInt(item.requestCode.match(/\d+/)?.[0] ?? "4", 10);
    return n > acc ? n : acc;
  }, 4);
  const requestCode = `BNT-${String(maxNum + 1).padStart(4, "0")}`;
  const now = new Date().toISOString();

  const item: AssistanceRequestItem = {
    id: `bnt-${String(maxNum + 1).padStart(4, "0")}`,
    requestCode,
    requesterEmail: input.requesterEmail,
    requesterName: input.requesterName,
    unitCode: input.unitCode,
    unitName: input.unitName,
    disabilityType: input.disabilityType,
    assistanceType: input.assistanceType.trim(),
    scheduleNote: input.scheduleNote.trim(),
    description: input.description.trim(),
    status: "DIAJUKAN",
    assignedUnit: `PLD & ${input.unitName}`,
    staffNote: "Pengajuan diterima sistem dan menunggu verifikasi profil oleh pengelola layanan.",
    createdAt: now,
    updatedAt: now,
  };

  store.assistanceRequests.unshift(item);
  createNotification({
    recipientRole: "PENGELOLA",
    title: `Permohonan Bantuan Baru (${requestCode})`,
    message: `${input.requesterName} mengajukan "${input.assistanceType}" untuk unit ${input.unitName}.`,
    linkHref: "/complaints",
  });
  return item;
}

export function updateAssistanceRequest(
  id: string,
  input: {
    status: AssistanceStatusKey;
    staffNote: string;
    assignedUnit?: string;
    clarificationRequest?: string;
  }
): AssistanceRequestItem | null {
  const store = getPortalStore();
  const target = store.assistanceRequests.find((item) => item.id === id);
  if (!target) return null;

  target.status = input.status;
  target.staffNote = input.staffNote.trim();
  if (input.assignedUnit && input.assignedUnit.trim()) {
    target.assignedUnit = input.assignedUnit.trim();
  }
  if (input.status === "PERLU_KLARIFIKASI") {
    target.clarificationRequest = (input.clarificationRequest ?? input.staffNote).trim();
    target.clarificationReply = undefined;
  }
  target.updatedAt = new Date().toISOString();

  createNotification({
    recipientEmail: target.requesterEmail,
    title:
      input.status === "PERLU_KLARIFIKASI"
        ? `Perlu Klarifikasi: ${target.requestCode}`
        : `Pembaruan Permohonan ${target.requestCode}`,
    message:
      input.status === "PERLU_KLARIFIKASI"
        ? `Pengelola meminta informasi tambahan: ${target.clarificationRequest}`
        : `Status menjadi ${ASSISTANCE_STATUS_LABELS[target.status]} (PIC: ${target.assignedUnit}). ${target.staffNote}`,
    linkHref: "/portal",
  });

  return target;
}

export function submitAssistanceClarification(
  id: string,
  requesterEmail: string,
  clarificationReply: string
):
  | { ok: true; item: AssistanceRequestItem }
  | { ok: false; reason: "not_found" | "forbidden" } {
  const store = getPortalStore();
  const target = store.assistanceRequests.find((item) => item.id === id);
  if (!target) return { ok: false, reason: "not_found" };
  if (target.requesterEmail !== requesterEmail) return { ok: false, reason: "forbidden" };

  const cleanReply = clarificationReply.trim();
  target.clarificationReply = cleanReply;
  target.status = "DIAJUKAN";
  target.staffNote = `[Klarifikasi Pemohon] ${cleanReply}`;
  target.updatedAt = new Date().toISOString();

  createNotification({
    recipientRole: "PENGELOLA",
    title: `Klarifikasi Diterima (${target.requestCode})`,
    message: `${target.requesterName} melampirkan klarifikasi: "${cleanReply.slice(0, 120)}"`,
    linkHref: "/complaints",
  });

  return { ok: true, item: target };
}

export function listDosenSupports(lecturerEmail?: string): DosenSupportRecord[] {
  const store = getPortalStore();
  return store.dosenSupports
    .filter((item) => !lecturerEmail || item.lecturerEmail === lecturerEmail)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createDosenSupport(input: {
  lecturerEmail: string;
  lecturerName: string;
  unitCode: string;
  unitName: string;
  courseName: string;
  accommodationType: string;
  studentCount: number;
  notes: string;
  needsPldFacilitation?: boolean;
}): DosenSupportRecord {
  const store = getPortalStore();
  const maxNum = store.dosenSupports.reduce((acc, item) => {
    const n = parseInt(item.id.match(/\d+/)?.[0] ?? "4", 10);
    return n > acc ? n : acc;
  }, 4);

  const needsPld = Boolean(input.needsPldFacilitation);
  const item: DosenSupportRecord = {
    id: `dsn-${String(maxNum + 1).padStart(4, "0")}`,
    lecturerEmail: input.lecturerEmail,
    lecturerName: input.lecturerName,
    unitCode: input.unitCode,
    unitName: input.unitName,
    courseName: input.courseName.trim(),
    accommodationType: input.accommodationType.trim(),
    studentCount: input.studentCount,
    status: needsPld ? "MENUNGGU_FASILITASI_PLD" : "AKTIF",
    needsPldFacilitation: needsPld,
    notes: input.notes.trim(),
    createdAt: new Date().toISOString(),
  };

  store.dosenSupports.unshift(item);

  if (needsPld) {
    createNotification({
      recipientRole: "PENGELOLA",
      title: `Permintaan Fasilitasi Dosen (${item.courseName})`,
      message: `${item.lecturerName} membutuhkan dukungan tambahan PLD untuk "${item.accommodationType}".`,
      linkHref: "/dosen",
    });
  }

  return item;
}

export function updateDosenSupportStatus(
  id: string,
  input: {
    status: "AKTIF" | "MENUNGGU_FASILITASI_PLD" | "SELESAI";
    pldResponse: string;
    actor: string;
  }
): DosenSupportRecord | null {
  const store = getPortalStore();
  const target = store.dosenSupports.find((item) => item.id === id);
  if (!target) return null;

  target.status = input.status;
  target.pldResponse = `${input.pldResponse.trim()} (${input.actor})`;

  createNotification({
    recipientEmail: target.lecturerEmail,
    title: `Tanggapan Fasilitasi ${target.courseName}`,
    message: `Status dukungan kelas: ${input.status}. ${input.pldResponse.trim()}`,
    linkHref: "/dosen",
  });

  return target;
}

export function getIntegrationState() {
  const store = getPortalStore();
  return {
    connectors: store.connectors,
    syncLogs: store.syncLogs,
  };
}

export function authorizeIntegrationConnector(connectorId: string, actor: string) {
  const store = getPortalStore();
  const conn = store.connectors.find((c) => c.id === connectorId);
  if (!conn) return null;

  const now = new Date().toISOString();
  conn.authStatus = "TEROTORISASI";
  conn.notes = `Akses API diotorisasi oleh ${actor}; siap untuk sinkronisasi terjadwal atau manual.`;
  store.syncLogs.unshift({
    id: `log-auth-${Date.now()}`,
    connectorId: conn.id,
    connectorName: conn.name,
    actor,
    status: "SUKSES",
    processedRecords: 0,
    rejectedRecords: 0,
    summary: "Otorisasi kredensial & izin baca sumber data disetujui.",
    executedAt: now,
  });
  store.syncLogs = store.syncLogs.slice(0, 20);
  return { connectors: store.connectors, syncLogs: store.syncLogs, connector: conn };
}

export function approveIntegrationDataset(connectorId: string, actor: string) {
  const store = getPortalStore();
  const conn = store.connectors.find((c) => c.id === connectorId);
  if (!conn) return null;

  const now = new Date().toISOString();
  conn.anomalyCount = 0;
  conn.validationStatus = "VALID";
  conn.approvalStatus = "DISETUJUI";
  conn.notes = `Dataset diverifikasi dan disetujui masuk ke perhitungan KPI oleh ${actor}.`;
  store.syncLogs.unshift({
    id: `log-approve-${Date.now()}`,
    connectorId: conn.id,
    connectorName: conn.name,
    actor,
    status: "SUKSES",
    processedRecords: conn.recordsSynced,
    rejectedRecords: 0,
    summary: `Dataset terverifikasi disetujui ke KPI oleh ${actor}; seluruh anomali selesai ditinjau.`,
    executedAt: now,
  });
  store.syncLogs = store.syncLogs.slice(0, 20);
  return { connectors: store.connectors, syncLogs: store.syncLogs, connector: conn };
}

export function runIntegrationSync(actor: string, connectorId?: string) {
  const store = getPortalStore();
  const now = new Date().toISOString();
  const targets = connectorId
    ? store.connectors.filter((c) => c.id === connectorId)
    : store.connectors;

  if (targets.length === 0) return null;

  if (connectorId && targets[0].authStatus === "PERLU_TINJAUAN") {
    const blockedConn = targets[0];
    store.syncLogs.unshift({
      id: `log-blocked-${Date.now()}`,
      connectorId: blockedConn.id,
      connectorName: blockedConn.name,
      actor,
      status: "PERINGATAN",
      processedRecords: 0,
      rejectedRecords: 0,
      summary: "Sinkronisasi ditunda: otorisasi akses sumber data masih PERLU_TINJAUAN.",
      executedAt: now,
    });
    store.syncLogs = store.syncLogs.slice(0, 20);
    return {
      blocked: true as const,
      connector: blockedConn,
      reason: `Integrasi "${blockedConn.name}" tertunda karena akses sumber data belum diotorisasi. Klik "Otorisasi Akses" terlebih dahulu.`,
      connectors: store.connectors,
      syncLogs: store.syncLogs,
    };
  }

  const createdLogs: IntegrationRunLog[] = [];
  for (const conn of targets) {
    if (conn.authStatus === "PERLU_TINJAUAN") {
      const skippedLog: IntegrationRunLog = {
        id: `log-skip-${Date.now()}-${conn.id}`,
        connectorId: conn.id,
        connectorName: conn.name,
        actor,
        status: "PERINGATAN",
        processedRecords: 0,
        rejectedRecords: 0,
        summary: "Dilewati saat sinkronisasi massal karena akses sumber belum diotorisasi.",
        executedAt: now,
      };
      store.syncLogs.unshift(skippedLog);
      createdLogs.push(skippedLog);
      continue;
    }

    conn.lastSyncedAt = now;
    if (conn.recordsSynced === 0) {
      conn.recordsSynced = 24;
    }
    const hasAnomalies = conn.anomalyCount > 0;
    conn.validationStatus = hasAnomalies ? "PERINGATAN" : "VALID";
    conn.approvalStatus = hasAnomalies ? "MENUNGGU_PERSETUJUAN" : "DISETUJUI";

    const log: IntegrationRunLog = {
      id: `log-${Date.now()}-${conn.id}`,
      connectorId: conn.id,
      connectorName: conn.name,
      actor,
      status: hasAnomalies ? "PERINGATAN" : "SUKSES",
      processedRecords: conn.recordsSynced,
      rejectedRecords: conn.anomalyCount,
      summary: hasAnomalies
        ? `${conn.recordsSynced} rekaman diproses dengan ${conn.anomalyCount} anomali terdeteksi — menunggu persetujuan dataset.`
        : `Verifikasi otorisasi & normalisasi ${conn.recordsSynced} rekaman berhasil tanpa duplikasi.`,
      executedAt: now,
    };
    store.syncLogs.unshift(log);
    createdLogs.push(log);
  }

  store.syncLogs = store.syncLogs.slice(0, 20);
  return {
    blocked: false as const,
    connectors: store.connectors,
    syncLogs: store.syncLogs,
    executed: createdLogs,
  };
}

export function listNotifications(email: string, role: UserRole): NotificationItem[] {
  const store = getPortalStore();
  return store.notifications
    .filter(
      (n) =>
        (n.recipientEmail && n.recipientEmail === email) ||
        (n.recipientRole && n.recipientRole === role)
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createNotification(input: {
  recipientEmail?: string;
  recipientRole?: UserRole;
  title: string;
  message: string;
  linkHref?: string;
}): NotificationItem {
  const store = getPortalStore();
  const item: NotificationItem = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    recipientEmail: input.recipientEmail,
    recipientRole: input.recipientRole,
    title: input.title,
    message: input.message,
    linkHref: input.linkHref,
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(item);
  store.notifications = store.notifications.slice(0, 60);
  return item;
}

export function markNotificationRead(
  id: string,
  email: string,
  role: UserRole
): NotificationItem | null {
  const store = getPortalStore();
  const target = store.notifications.find(
    (n) =>
      n.id === id &&
      ((n.recipientEmail && n.recipientEmail === email) ||
        (n.recipientRole && n.recipientRole === role))
  );
  if (!target) return null;
  target.read = true;
  return target;
}

export function markAllNotificationsRead(email: string, role: UserRole): number {
  const store = getPortalStore();
  let count = 0;
  for (const n of store.notifications) {
    if (
      !n.read &&
      ((n.recipientEmail && n.recipientEmail === email) ||
        (n.recipientRole && n.recipientRole === role))
    ) {
      n.read = true;
      count += 1;
    }
  }
  return count;
}

export function listDisabilityProfiles(): DisabilityProfileItem[] {
  const store = getPortalStore();
  return [...store.disabilityProfiles].sort((a, b) =>
    a.verificationStatus === b.verificationStatus
      ? b.updatedAt.localeCompare(a.updatedAt)
      : a.verificationStatus === "MENUNGGU_VERIFIKASI"
      ? -1
      : 1
  );
}

export function getDisabilityProfileByEmail(email: string): DisabilityProfileItem | null {
  const store = getPortalStore();
  return store.disabilityProfiles.find((p) => p.userEmail === email) ?? null;
}

export function updateDisabilityProfile(
  userEmail: string,
  patch: {
    disabilityType: DisabilityKey;
    accessPreferences: string;
    fallbackName?: string;
    fallbackUnitCode?: string;
    fallbackUnitName?: string;
  }
): DisabilityProfileItem {
  const store = getPortalStore();
  const existing = store.disabilityProfiles.find((p) => p.userEmail === userEmail);
  const now = new Date().toISOString();

  if (existing) {
    existing.disabilityType = patch.disabilityType;
    existing.accessPreferences = patch.accessPreferences.trim();
    existing.verificationStatus = "MENUNGGU_VERIFIKASI";
    existing.verifiedBy = undefined;
    existing.updatedAt = now;

    createNotification({
      recipientRole: "PENGELOLA",
      title: `Pembaruan Profil Disabilitas (${existing.nim})`,
      message: `${existing.studentName} memperbarui preferensi akses dan memerlukan verifikasi ulang.`,
      linkHref: "/students",
    });

    return existing;
  }

  const created: DisabilityProfileItem = {
    id: `prof-${Date.now()}`,
    userEmail,
    studentName: patch.fallbackName ?? userEmail,
    nim: "MHS-BARU",
    unitCode: patch.fallbackUnitCode ?? "FSH",
    unitName: patch.fallbackUnitName ?? "FSH",
    disabilityType: patch.disabilityType,
    accessPreferences: patch.accessPreferences.trim(),
    verificationStatus: "MENUNGGU_VERIFIKASI",
    updatedAt: now,
  };
  store.disabilityProfiles.unshift(created);
  return created;
}

export function verifyDisabilityProfile(
  id: string,
  verifierName: string
): DisabilityProfileItem | null {
  const store = getPortalStore();
  const target = store.disabilityProfiles.find((p) => p.id === id);
  if (!target) return null;

  target.verificationStatus = "TERVERIFIKASI";
  target.verifiedBy = verifierName;
  target.updatedAt = new Date().toISOString();

  createNotification({
    recipientEmail: target.userEmail,
    title: "Profil Disabilitas Terverifikasi",
    message: `Profil kebutuhan akses Anda telah diverifikasi oleh ${verifierName}.`,
    linkHref: "/portal",
  });

  return target;
}

export function getDecisionsAndReviews() {
  const store = getPortalStore();
  return {
    reviewedInsightIds: store.reviewedInsightIds,
    decisions: [...store.decisions].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
  };
}

export function markInsightReviewed(insightId: string) {
  const store = getPortalStore();
  if (!store.reviewedInsightIds.includes(insightId)) {
    store.reviewedInsightIds.push(insightId);
  }
  return { reviewedInsightIds: store.reviewedInsightIds };
}

export function createImprovementDecision(input: {
  insightId?: string;
  insightTitle: string;
  priority: "Tinggi" | "Sedang" | "Rendah";
  picUnit: string;
  directive: string;
  decidedBy: string;
}): ImprovementDecisionItem {
  const store = getPortalStore();
  const maxNum = store.decisions.reduce((acc, d) => {
    const n = parseInt(d.decisionCode.match(/\d+/)?.[0] ?? "2", 10);
    return n > acc ? n : acc;
  }, 2);
  const decisionCode = `KPT-${String(maxNum + 1).padStart(4, "0")}`;
  const now = new Date().toISOString();

  const item: ImprovementDecisionItem = {
    id: `dec-${String(maxNum + 1).padStart(4, "0")}`,
    decisionCode,
    insightId: input.insightId,
    insightTitle: input.insightTitle.trim(),
    priority: input.priority,
    picUnit: input.picUnit.trim(),
    directive: input.directive.trim(),
    status: "DITETAPKAN",
    decidedBy: input.decidedBy,
    progressNote: "Keputusan perbaikan baru ditetapkan; diteruskan ke unit penanggung jawab.",
    createdAt: now,
    updatedAt: now,
  };

  store.decisions.unshift(item);
  if (input.insightId && !store.reviewedInsightIds.includes(input.insightId)) {
    store.reviewedInsightIds.push(input.insightId);
  }

  createNotification({
    recipientRole: "PENGELOLA",
    title: `Keputusan Perbaikan Baru (${decisionCode})`,
    message: `${input.decidedBy} menetapkan arahan prioritas ${input.priority} kepada ${input.picUnit}.`,
    linkHref: "/ai-insight",
  });

  return item;
}

export function updateImprovementDecision(
  id: string,
  input: { status: DecisionStatusKey; progressNote: string }
): ImprovementDecisionItem | null {
  const store = getPortalStore();
  const target = store.decisions.find((d) => d.id === id);
  if (!target) return null;

  target.status = input.status;
  target.progressNote = input.progressNote.trim();
  target.updatedAt = new Date().toISOString();
  return target;
}
