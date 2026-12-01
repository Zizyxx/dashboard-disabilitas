import {
  ComplaintCategory,
  ComplaintStatus,
  DisabilityType,
  FacilityComponent,
  Gender,
  PrismaClient,
  UnitType,
} from "@prisma/client";
import { classifyComplaint } from "../src/lib/analytics";

const prisma = new PrismaClient();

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

const UNITS_DATA: {
  code: string;
  name: string;
  shortName: string;
  type: UnitType;
  studentCount: number;
  prodi: string[];
  building: string;
}[] = [
  {
    code: "FITK",
    name: "Fakultas Ilmu Tarbiyah dan Keguruan",
    shortName: "FITK",
    type: "FAKULTAS",
    studentCount: 22,
    prodi: ["Pendidikan Agama Islam", "Pendidikan Bahasa Inggris", "Pendidikan Matematika", "PGMI"],
    building: "Gedung FITK",
  },
  {
    code: "FSH",
    name: "Fakultas Syariah dan Hukum",
    shortName: "FSH",
    type: "FAKULTAS",
    studentCount: 18,
    prodi: ["Hukum Keluarga", "Ilmu Hukum", "Hukum Ekonomi Syariah", "Perbandingan Mazhab"],
    building: "Gedung FSH",
  },
  {
    code: "FU",
    name: "Fakultas Ushuluddin",
    shortName: "FU",
    type: "FAKULTAS",
    studentCount: 10,
    prodi: ["Aqidah dan Filsafat Islam", "Ilmu Al-Qur'an dan Tafsir", "Studi Agama-Agama"],
    building: "Gedung Ushuluddin",
  },
  {
    code: "FDIKOM",
    name: "Fakultas Dakwah dan Ilmu Komunikasi",
    shortName: "FDIKOM",
    type: "FAKULTAS",
    studentCount: 16,
    prodi: ["Komunikasi dan Penyiaran Islam", "Jurnalistik", "Bimbingan dan Penyuluhan Islam"],
    building: "Gedung FDIKOM",
  },
  {
    code: "FEB",
    name: "Fakultas Ekonomi dan Bisnis",
    shortName: "FEB",
    type: "FAKULTAS",
    studentCount: 14,
    prodi: ["Manajemen", "Akuntansi", "Ekonomi Syariah", "Ekonomi Pembangunan"],
    building: "Gedung FEB",
  },
  {
    code: "FST",
    name: "Fakultas Sains dan Teknologi",
    shortName: "FST",
    type: "FAKULTAS",
    studentCount: 20,
    prodi: ["Teknik Informatika", "Sistem Informasi", "Matematika", "Biologi"],
    building: "Gedung FST",
  },
  {
    code: "FISIP",
    name: "Fakultas Ilmu Sosial dan Ilmu Politik",
    shortName: "FISIP",
    type: "FAKULTAS",
    studentCount: 15,
    prodi: ["Ilmu Politik", "Sosiologi", "Hubungan Internasional"],
    building: "Gedung FISIP",
  },
  {
    code: "FPSI",
    name: "Fakultas Psikologi",
    shortName: "FPSI",
    type: "FAKULTAS",
    studentCount: 13,
    prodi: ["Psikologi"],
    building: "Gedung Psikologi",
  },
  {
    code: "REKTORAT",
    name: "Administrasi Pusat / Gedung Rektorat",
    shortName: "Admin Pusat",
    type: "UNIT_LAYANAN",
    studentCount: 0,
    prodi: [],
    building: "Gedung Rektorat",
  },
  {
    code: "PERPUS",
    name: "Perpustakaan Utama",
    shortName: "Perpustakaan",
    type: "UNIT_LAYANAN",
    studentCount: 0,
    prodi: [],
    building: "Gedung Perpustakaan Utama",
  },
  {
    code: "PUSTIPANDA",
    name: "Pusat Teknologi Informasi dan Pangkalan Data",
    shortName: "PUSTIPANDA",
    type: "UNIT_LAYANAN",
    studentCount: 0,
    prodi: [],
    building: "Gedung PUSTIPANDA",
  },
  {
    code: "PLD",
    name: "Pusat Layanan Disabilitas",
    shortName: "PLD",
    type: "UNIT_LAYANAN",
    studentCount: 0,
    prodi: [],
    building: "Gedung Student Center (PLD)",
  },
];

const ASSISTANCE_BY_DISABILITY: Record<DisabilityType, string[][]> = {
  TUNANETRA: [
    ["Pendamping baca", "Materi format braille/audio"],
    ["Orientasi mobilitas", "Alat bantu screen reader"],
    ["Pendamping ujian", "Materi format teks/Word"],
  ],
  TUNARUNGU: [
    ["Juru bahasa isyarat", "Notetaker/Captioning"],
    ["Notetaker perkuliahan", "Transkrip audio"],
    ["Juru bahasa isyarat"],
  ],
  DAKSA: [
    ["Aksesibilitas ruang kelas", "Pendamping mobilitas"],
    ["Kursi roda", "Ruang ujian lantai dasar"],
    ["Aksesibilitas ruang"],
  ],
  NEURODIVERGEN: [
    ["Perpanjangan waktu ujian", "Ruang ujian tenang"],
    ["Pendampingan akademik", "Jadwal terstruktur"],
    ["Ruang tenang", "Konseling berkala"],
  ],
  LAINNYA: [["Konseling berkala"], ["Pendampingan akademik", "Fleksibilitas presensi"]],
};

const COMPLAINT_TEMPLATES: Record<
  ComplaintCategory,
  { summary: string; description: string; disability?: DisabilityType }[]
> = {
  DIGITAL: [
    {
      summary: "Menu AIS tidak terbaca screen reader",
      description: "Menu navigasi pengisian KRS pada portal AIS tidak memiliki label ARIA sehingga pembaca layar NVDA hanya membaca tombol kosong.",
      disability: "TUNANETRA",
    },
    {
      summary: "Dokumen PDF materi berbasis gambar tanpa teks alternatif",
      description: "Modul perkuliahan diunggah sebagai file PDF hasil pemindaian kamera tanpa OCR dan tanpa teks alternatif.",
      disability: "TUNANETRA",
    },
    {
      summary: "Tombol unggah tugas e-Semesta tidak bisa diakses keyboard",
      description: "Saat menavigasi dengan tombol Tab di e-Semesta, fokus keyboard melompati tombol unggah berkas tugas.",
      disability: "TUNANETRA",
    },
    {
      summary: "CAPTCHA login portal akademik tanpa alternatif audio",
      description: "Verifikasi gambar CAPTCHA di halaman login mahasiswa tidak menyediakan opsi suara untuk tunanetra.",
      disability: "TUNANETRA",
    },
    {
      summary: "Struktur heading website fakultas tidak berurutan",
      description: "Lompatan heading H1 ke H4 di halaman pengumuman website fakultas membingungkan navigasi screen reader.",
      disability: "TUNANETRA",
    },
    {
      summary: "Kontras warna menu portal terlalu rendah bagi low vision",
      description: "Teks abu-abu muda pada latar putih di menu kalender akademik sulit dibaca oleh mahasiswa low vision.",
      disability: "TUNANETRA",
    },
    {
      summary: "Banner pengumuman beasiswa berupa gambar tanpa alt text",
      description: "Informasi jadwal pendaftaran beasiswa diunggah sebagai poster JPG tanpa deskripsi teks maupun alt text.",
      disability: "TUNANETRA",
    },
    {
      summary: "Screen reader TalkBack gagal membaca tabel jadwal kuliah",
      description: "Tabel jadwal pada portal akademik mobile tidak memiliki tag header kolom semantik.",
      disability: "TUNANETRA",
    },
  ],
  FISIK: [
    {
      summary: "Akses ramp terhalang parkir motor",
      description: "Jalur landai menuju lobi utama gedung terhalang deretan sepeda motor yang diparkir di depan pintu akses.",
      disability: "DAKSA",
    },
    {
      summary: "Lift belum memiliki informasi suara penyebut lantai",
      description: "Penumpang tunanetra kesulitan mengetahui lantai tujuan karena modul audio pada lift belum berfungsi.",
      disability: "TUNANETRA",
    },
    {
      summary: "Toilet aksesibel lantai dasar sering terkunci",
      description: "Kamar mandi khusus penyandang disabilitas di lantai dasar terkunci dan kunci tidak tersedia di pos jaga.",
      disability: "DAKSA",
    },
    {
      summary: "Guiding block di koridor penghubung terputus",
      description: "Ubin pemandu jalur tunanetra terputus di area tangga utama dan tertutup pot tanaman.",
      disability: "TUNANETRA",
    },
    {
      summary: "Konfigurasi meja ruang layanan belum ramah kursi roda",
      description: "Tinggi meja loket pelayanan mencapai 115 cm sehingga pengguna kursi roda sulit mengisi formulir.",
      disability: "DAKSA",
    },
    {
      summary: "Pegangan tangan tangga gedung kuliah longgar",
      description: "Handrail di sisi kanan tangga menuju lantai 2 goyang dan berisiko membahayakan pengguna.",
      disability: "DAKSA",
    },
    {
      summary: "Pintu toilet aksesibel membuka ke dalam dan sempit",
      description: "Kursi roda kesulitan bermanuver keluar masuk karena arah bukaan pintu mengarah ke dalam ruang toilet.",
      disability: "DAKSA",
    },
    {
      summary: "Lampu koridor menuju ruang ujian terlalu redup",
      description: "Pencahayaan lorong lantai 2 kurang memadai bagi mahasiswa dengan hambatan penglihatan low vision.",
      disability: "TUNANETRA",
    },
  ],
  AKADEMIK: [
    {
      summary: "Video perkuliahan daring tanpa subtitle atau transkrip",
      description: "Rekaman kuliah asinkron belum disertai takarir sehingga mahasiswa tunarungu kesulitan mengikuti penjelasan.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Permohonan perpanjangan waktu ujian belum diakomodasi",
      description: "Pengawas ujian belum menerima surat instruksi perpanjangan waktu 25% bagi mahasiswa neurodivergen.",
      disability: "NEURODIVERGEN",
    },
    {
      summary: "Materi perkuliahan tidak tersedia dalam format teks aksesibel",
      description: "Slide kuliah berisi gambar bagan tanpa catatan teks atau file Word pendamping.",
      disability: "TUNANETRA",
    },
    {
      summary: "Jadwal kelas dipindahkan ke lantai 4 tanpa lift",
      description: "Perubahan ruang kuliah mendadak ke gedung tanpa lift menyulitkan mahasiswa pengguna kursi roda.",
      disability: "DAKSA",
    },
    {
      summary: "Ruang ujian terlalu bising bagi mahasiswa neurodivergen",
      description: "Pelaksanaan ujian di aula gabungan tanpa ruang tenang menyebabkan distraksi sensorik.",
      disability: "NEURODIVERGEN",
    },
    {
      summary: "Panduan praktikum laboratorium belum adaptif",
      description: "Modul praktikum belum memiliki alternatif deskripsi taktil atau pendampingan asisten.",
      disability: "TUNANETRA",
    },
    {
      summary: "Soal ujian berbasis grafik tanpa deskripsi verbal",
      description: "Soal UTS menampilkan gambar diagram tanpa keterangan tertulis bagi pembaca layar.",
      disability: "TUNANETRA",
    },
    {
      summary: "Ketiadaan notetaker saat diskusi kelas cepat",
      description: "Mahasiswa tunarungu memerlukan pencatat materi selama kuliah tatap muka berlangsung.",
      disability: "TUNARUNGU",
    },
  ],
  KOMUNIKASI: [
    {
      summary: "Petugas belum memahami kebutuhan komunikasi pengguna",
      description: "Staf loket berbicara cepat sambil menunduk sehingga mahasiswa tunarungu tidak dapat membaca gerak bibir.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Tidak tersedia juru bahasa isyarat saat seminar fakultas",
      description: "Acara seminar akademik wajib belum menghadirkan juru bahasa isyarat BISINDO.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Panggilan antrean loket hanya berupa suara tanpa layar teks",
      description: "Mahasiswa tunarungu terlewat giliran pelayanan karena nomor antrean hanya dipanggil lewat pengeras suara.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Layanan informasi tidak menyediakan narahubung chat teks",
      description: "Pusat bantuan administrasi hanya menerima panggilan telepon suara.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Layar antrean belum dilengkapi pengumuman suara",
      description: "Mahasiswa tunanetra tidak mengetahui nomor gilirannya karena layar antrean tidak bersuara.",
      disability: "TUNANETRA",
    },
    {
      summary: "Petugas front office kurang sensitif saat antrean padat",
      description: "Diperlukan pelatihan etika pendampingan disabilitas bagi staf pelayanan terpadu.",
      disability: "NEURODIVERGEN",
    },
    {
      summary: "Pengumuman perubahan jadwal hanya ditempel fisik di mading",
      description: "Informasi mendadak tidak dibagikan dalam format teks digital yang ramah pembaca layar.",
      disability: "TUNANETRA",
    },
    {
      summary: "Penjelasan prosedur registrasi ulang disampaikan terlalu cepat",
      description: "Mahasiswa membutuhkan panduan visual tertulis langkah demi langkah di loket.",
      disability: "NEURODIVERGEN",
    },
  ],
  TATA_KELOLA: [
    {
      summary: "Prosedur permohonan pendampingan ujian belum jelas",
      description: "Alur pengajuan relawan pendamping antara prodi, fakultas, dan PLD belum seragam.",
      disability: "LAINNYA",
    },
    {
      summary: "Tindak lanjut pengaduan belum ada kabar perkembangan",
      description: "Tiket perbaikan fasilitas sudah diajukan lebih dari satu minggu namun belum ada pembaruan status.",
      disability: "DAKSA",
    },
    {
      summary: "Data kebutuhan khusus mahasiswa belum tersinkron ke prodi",
      description: "Dosen pengampu tidak memperoleh informasi akomodasi layak di awal semester.",
      disability: "NEURODIVERGEN",
    },
    {
      summary: "Surat rekomendasi akomodasi ujian terlambat diterbitkan",
      description: "Proses tanda tangan berjenjang membuat surat izin alat bantu terlambat terbit saat UTS.",
      disability: "TUNANETRA",
    },
    {
      summary: "Koordinasi jadwal juru bahasa isyarat antar unit bentrok",
      description: "Penugasan JBI belum terkoordinasi dalam satu jadwal terpusat.",
      disability: "TUNARUNGU",
    },
    {
      summary: "Pelaporan kebutuhan alat bantu harus diulang setiap semester",
      description: "Data profil disabilitas dan riwayat akomodasi mahasiswa belum tersimpan berkelanjutan.",
      disability: "LAINNYA",
    },
    {
      summary: "Penanggung jawab perbaikan hasil audit gedung belum jelas",
      description: "Tindak lanjut temuan toilet dan ramp tertunda karena tumpang tindih kewenangan bagian umum.",
      disability: "DAKSA",
    },
    {
      summary: "Belum ada mekanisme umpan balik setelah tiket diselesaikan",
      description: "Pelapor tidak menerima konfirmasi verifikasi lapangan saat tiket ditutup.",
      disability: "LAINNYA",
    },
  ],
};

const SURVEY_COMMENTS_POSITIVE = [
  "Pendampingan dosen dan teman sangat membantu selama perkuliahan.",
  "Layanan Perpustakaan Digital sudah nyaman digunakan dengan screen reader.",
  "Petugas PLD sangat responsif saat pengajuan relawan pendamping ujian.",
  "Akses digital sudah membaik, tetapi masih ada dokumen PDF yang tidak terbaca.",
  "Kursi prioritas dan pelayanan staf loket pusat sudah cukup ramah.",
  "Koordinasi perpanjangan waktu ujian di prodi berjalan lancar.",
];

const SURVEY_COMMENTS_CRITICAL = [
  "Lift sebaiknya memiliki informasi suara untuk penanda lantai.",
  "Masih banyak file pengumuman berupa gambar JPG tanpa teks alternatif.",
  "Akses ramp di gedung fakultas sering terhalang kendaraan parkir.",
  "Petugas front office masih perlu pelatihan komunikasi dengan tunarungu.",
  "Toilet aksesibel lantai dasar perlu dibuka secara rutin dan dilengkapi pegangan.",
  "Menu pengisian KRS di AIS masih membingungkan saat memakai NVDA.",
];

async function main() {
  const rand = createRng(2026);
  const now = new Date();

  console.log("[seed] Membersihkan data lama...");
  await prisma.complaintUpdate.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.physicalAudit.deleteMany();
  await prisma.building.deleteMany();
  await prisma.digitalAudit.deleteMany();
  await prisma.digitalSystem.deleteMany();
  await prisma.satisfactionSurvey.deleteMany();
  await prisma.monthlyMetric.deleteMany();
  await prisma.student.deleteMany();
  await prisma.unit.deleteMany();

  console.log("[seed] Membuat 12 unit (8 fakultas + 4 unit layanan)...");
  const unitRecords = new Map<string, { id: string; code: string; name: string }>();
  for (const u of UNITS_DATA) {
    const created = await prisma.unit.create({
      data: {
        code: u.code,
        name: u.name,
        shortName: u.shortName,
        type: u.type,
      },
    });
    unitRecords.set(u.code, created);
  }

  // 1. Seed 128 mahasiswa dengan distribusi persis: 28, 34, 32, 22, 12
  const disabilityPool: DisabilityType[] = [
    ...Array(28).fill("TUNANETRA"),
    ...Array(34).fill("TUNARUNGU"),
    ...Array(32).fill("DAKSA"),
    ...Array(22).fill("NEURODIVERGEN"),
    ...Array(12).fill("LAINNYA"),
  ];
  const shuffledDisabilities = shuffle(disabilityPool, rand);
  const initialsFirst = ["A", "B", "D", "E", "F", "H", "I", "K", "L", "M", "N", "R", "S", "T", "Y", "Z"];
  const initialsLast = ["A", "F", "H", "K", "M", "N", "P", "R", "S", "W", "Y"];

  // Tepat 45 mahasiswa butuh pendampingan
  const assistanceFlags = shuffle(
    [...Array(45).fill(true), ...Array(128 - 45).fill(false)],
    rand
  );

  let stuIdx = 0;
  for (const u of UNITS_DATA) {
    if (u.studentCount === 0) continue;
    const unitRec = unitRecords.get(u.code)!;
    for (let i = 0; i < u.studentCount; i++) {
      const disability = shuffledDisabilities[stuIdx];
      const needsAssistance = assistanceFlags[stuIdx];
      const assistanceTypes = needsAssistance
        ? pick(ASSISTANCE_BY_DISABILITY[disability], rand)
        : [];
      const cohort = pick([2022, 2023, 2024, 2025, 2026], rand);
      const gender: Gender = rand() > 0.48 ? "P" : "L";
      const initials = `${pick(initialsFirst, rand)}.${pick(initialsLast, rand)}.`;
      const nim = `11${String(cohort).slice(2)}026${String(stuIdx + 1).padStart(4, "0")}`;
      const regDaysAgo = Math.floor(rand() * 340) + 5;

      await prisma.student.create({
        data: {
          nim,
          initials,
          gender,
          programStudi: pick(u.prodi, rand),
          cohortYear: cohort,
          disabilityType: disability,
          needsAssistance,
          assistanceTypes,
          registeredAt: daysAgo(now, regDaysAgo, rand),
          unitId: unitRec.id,
        },
      });
      stuIdx += 1;
    }
  }
  console.log(`[seed] ${stuIdx} mahasiswa pseudonim berhasil dibuat.`);

  // 2. Gedung & Audit Fisik (1 gedung per unit × 5 komponen × 2 waktu audit)
  // Target rata-rata komponen terbaru ≈ Ramp 80, Lift 70, Toilet 65, Guiding Block 82, Ruang Layanan 60
  const unitPhysicalBias: Record<string, number> = {
    REKTORAT: 18,
    PERPUS: 16,
    FST: 6,
    PUSTIPANDA: 5,
    PLD: 4,
    FEB: 2,
    FPSI: 1,
    FDIKOM: 0,
    FISIP: -2,
    FU: -4,
    FITK: -5,
    FSH: -17,
  };

  const baseComponentScores: Record<FacilityComponent, { base: number; findingLow: string; findingOk: string; rec: string }> = {
    RAMP: {
      base: 81,
      findingLow: "Kemiringan ramp melebihi standar 1:12 dan sering terhalang kendaraan parkir.",
      findingOk: "Jalur ramp tersedia dengan permukaan anti-selip dan pegangan ganda.",
      rec: "Pasang pembatas parkir di akses ramp dan perbaiki kemiringan lantai masuk.",
    },
    LIFT: {
      base: 71,
      findingLow: "Lift belum memiliki informasi suara penyebut lantai dan tombol braille pudar.",
      findingOk: "Lift berfungsi baik dengan tombol rendah yang mudah dijangkau kursi roda.",
      rec: "Tambahkan modul audio penyebut lantai serta pelat huruf timbul braille.",
    },
    TOILET: {
      base: 66,
      findingLow: "Toilet aksesibel lantai dasar sering terkunci dan ruang manuver kursi roda sempit.",
      findingOk: "Toilet ramah disabilitas dilengkapi handrail sisi dinding dan bel darurat.",
      rec: "Pastikan toilet aksesibel selalu terbuka dan pasang handrail standar serta pintu geser.",
    },
    GUIDING_BLOCK: {
      base: 83,
      findingLow: "Guiding block di koridor penghubung terputus dan sebagian tertutup pot.",
      findingOk: "Ubin pemandu jalur tunanetra terpasang konsisten dari gerbang hingga lobi.",
      rec: "Sambungkan jalur ubin pemandu yang terputus dan sterilkan koridor dari penghalang.",
    },
    RUANG_LAYANAN: {
      base: 61,
      findingLow: "Konfigurasi meja layanan terlalu tinggi dan belum ada loket khusus kursi roda.",
      findingOk: "Ruang layanan memiliki loket rendah ramah kursi roda dan kursi tunggu prioritas.",
      rec: "Sediakan meja layanan rendah (75 cm) dan area tunggu prioritas yang jelas.",
    },
  };

  const components: FacilityComponent[] = [
    "RAMP",
    "LIFT",
    "TOILET",
    "GUIDING_BLOCK",
    "RUANG_LAYANAN",
  ];

  for (const u of UNITS_DATA) {
    const unitRec = unitRecords.get(u.code)!;
    const building = await prisma.building.create({
      data: {
        name: u.building,
        unitId: unitRec.id,
      },
    });

    const bias = unitPhysicalBias[u.code] ?? 0;
    for (const comp of components) {
      const cfg = baseComponentScores[comp];
      const latestScore = clamp(cfg.base + bias + (rand() * 6 - 3), 40, 96);
      const prevScore = clamp(latestScore - (3 + Math.floor(rand() * 6)), 35, 92);

      // Audit lama (~180 hari lalu)
      await prisma.physicalAudit.create({
        data: {
          buildingId: building.id,
          component: comp,
          score: prevScore,
          finding: prevScore < 72 ? cfg.findingLow : cfg.findingOk,
          recommendation: cfg.rec,
          auditedAt: daysAgo(now, 180 + Math.floor(rand() * 15)),
          auditor: "Tim Audit Sarpras & PLD",
        },
      });

      // Audit terbaru (~10-25 hari lalu)
      await prisma.physicalAudit.create({
        data: {
          buildingId: building.id,
          component: comp,
          score: latestScore,
          finding: latestScore < 72 ? cfg.findingLow : cfg.findingOk,
          recommendation: cfg.rec,
          auditedAt: daysAgo(now, 10 + Math.floor(rand() * 15)),
          auditor: "Tim Audit Sarpras & PLD",
        },
      });
    }
  }
  console.log("[seed] 12 gedung dan 120 entri audit fisik berhasil dibuat.");

  // 3. Sistem Digital & Audit Digital (8 sistem × 2 audit)
  const digitalSystemsData = [
    {
      name: "AIS (Academic Information System)",
      url: "https://ais.uinjkt.ac.id",
      category: "Akademik",
      unitCode: "PUSTIPANDA",
      scores: { sr: 56, kb: 82, hd: 64, alt: 70, cc: 74 },
      findings: "Menu navigasi dan tombol pengisian KRS belum terbaca optimal oleh screen reader; struktur heading melompat.",
    },
    {
      name: "e-Semesta (LMS)",
      url: "https://e-semesta.uinjkt.ac.id",
      category: "Akademik",
      unitCode: "PUSTIPANDA",
      scores: { sr: 73, kb: 83, hd: 78, alt: 80, cc: 82 },
      findings: "Navigasi keyboard baik, namun beberapa dokumen PDF unggahan dosen masih berbasis gambar.",
    },
    {
      name: "Website FSH",
      url: "https://fsh.uinjkt.ac.id",
      category: "Informasi",
      unitCode: "FSH",
      scores: { sr: 58, kb: 66, hd: 60, alt: 56, cc: 70 },
      findings: "Dokumen pengumuman berbasis gambar tanpa teks alternatif dan tombol form belum berlabel ARIA.",
    },
    {
      name: "Website FITK",
      url: "https://fitk.uinjkt.ac.id",
      category: "Informasi",
      unitCode: "FITK",
      scores: { sr: 68, kb: 74, hd: 71, alt: 69, cc: 78 },
      findings: "Beberapa infografis kegiatan dan PDF edaran belum dilengkapi teks alternatif.",
    },
    {
      name: "Website FST",
      url: "https://fst.uinjkt.ac.id",
      category: "Informasi",
      unitCode: "FST",
      scores: { sr: 74, kb: 76, hd: 74, alt: 72, cc: 79 },
      findings: "Struktur navigasi cukup baik, perlu perbaikan alt text pada arsip berita.",
    },
    {
      name: "Website Utama Universitas",
      url: "https://uinjkt.ac.id",
      category: "Informasi",
      unitCode: "REKTORAT",
      scores: { sr: 76, kb: 78, hd: 75, alt: 72, cc: 80 },
      findings: "Kontras warna baik, namun beberapa banner acara masih memerlukan teks deskriptif.",
    },
    {
      name: "Perpustakaan Digital",
      url: "https://digilib.uinjkt.ac.id",
      category: "Perpustakaan",
      unitCode: "PERPUS",
      scores: { sr: 88, kb: 87, hd: 89, alt: 86, cc: 91 },
      findings: "Perpustakaan digital menunjukkan tingkat aksesibilitas paling baik dengan dukungan NVDA dan keyboard.",
    },
    {
      name: "Portal Layanan PLD Online",
      url: "https://pld.uinjkt.ac.id",
      category: "Layanan",
      unitCode: "PLD",
      scores: { sr: 84, kb: 82, hd: 83, alt: 80, cc: 86 },
      findings: "Aksesibilitas formulir permohonan pendamping baik, perlu penambahan transkrip video panduan.",
    },
  ];

  for (const ds of digitalSystemsData) {
    const unitRec = unitRecords.get(ds.unitCode);
    const sys = await prisma.digitalSystem.create({
      data: {
        name: ds.name,
        url: ds.url,
        category: ds.category,
        unitId: unitRec?.id ?? null,
      },
    });
    const overall = Math.round(
      (ds.scores.sr + ds.scores.kb + ds.scores.hd + ds.scores.alt + ds.scores.cc) / 5
    );
    const prevOverall = Math.max(45, overall - 4);

    await prisma.digitalAudit.create({
      data: {
        systemId: sys.id,
        screenReader: Math.max(40, ds.scores.sr - 4),
        keyboard: Math.max(45, ds.scores.kb - 3),
        headingStructure: Math.max(45, ds.scores.hd - 4),
        altText: Math.max(40, ds.scores.alt - 5),
        colorContrast: Math.max(55, ds.scores.cc - 3),
        overall: prevOverall,
        findings: ds.findings,
        auditedAt: daysAgo(now, 185),
        auditor: "Tim Audit Aksesibilitas Digital",
      },
    });

    await prisma.digitalAudit.create({
      data: {
        systemId: sys.id,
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
    });
  }
  console.log("[seed] 8 sistem digital dan 16 audit digital berhasil dibuat.");

  // 4. Pengaduan (~170 tiket tersebar 12 bulan, tepat 23 aktif, tren DIGITAL naik >= 18%)
  // Strategi: buat 147 tiket SELESAI di bulan-bulan lalu + 30 hari terakhir (termasuk ~8 tiket screen reader selesai baru),
  // lalu 23 tiket AKTIF (PROSES/DITANGANI) dengan usia 1..18 hari (FSH punya paling banyak tiket aktif & tua agar Skor Risiko = Tinggi).
  const activeBlueprints: {
    code: string;
    unit: string;
    cat: ComplaintCategory;
    status: ComplaintStatus;
    ageDays: number;
    summary: string;
    desc: string;
    dis: DisabilityType;
  }[] = [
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
  const allUnitCodes = UNITS_DATA.map((u) => u.code);

  // Masukkan 23 tiket aktif
  for (const ab of activeBlueprints) {
    const createdAt = daysAgo(now, ab.ageDays, rand);
    const fullText = `${ab.summary}. ${ab.desc}`;
    const ai = classifyComplaint(fullText, ab.ageDays);
    const unitRec = unitRecords.get(ab.unit)!;

    const comp = await prisma.complaint.create({
      data: {
        ticketCode: ab.code,
        summary: ab.summary,
        description: ab.desc,
        category: ab.cat,
        urgency: ai.urgency,
        status: ab.status,
        channel: pick(channels, rand),
        disabilityType: ab.dis,
        unitId: unitRec.id,
        createdAt,
        resolvedAt: null,
        aiCategory: ai.category,
        aiUrgency: ai.urgency,
        aiConfidence: ai.confidence,
      },
    });

    await prisma.complaintUpdate.create({
      data: {
        complaintId: comp.id,
        status: "PROSES",
        note: "Tiket diterima sistem dan diklasifikasikan otomatis untuk diteruskan ke unit terkait.",
        actor: "Sistem & Admin PLD",
        createdAt,
      },
    });

    if (ab.status === "DITANGANI") {
      await prisma.complaintUpdate.create({
        data: {
          complaintId: comp.id,
          status: "DITANGANI",
          note: "Unit terkait telah meninjau kendala dan menjadwalkan tindak lanjut perbaikan.",
          actor: `Koordinator Inklusif ${ab.unit}`,
          createdAt: daysAgo(now, Math.max(1, ab.ageDays - 2), rand),
        },
      });
    }
  }

  // Tiket SELESAI historis: 147 tiket selama 12 bulan terakhir (total 170 tiket)
  // Atur distribusi bulanan agar 2 bulan terakhir memiliki lonjakan keluhan DIGITAL >= 25% dibanding 2 bulan sebelumnya
  // dan ada ~4 tiket screen reader baru yang sudah selesai dalam 25 hari terakhir (sehingga total keluhan screen reader 30 hari terakhir ~12)
  const resolvedMonthlyCounts: { monthsAgo: number; digital: number; other: number }[] = [
    { monthsAgo: 11, digital: 3, other: 7 },
    { monthsAgo: 10, digital: 3, other: 8 },
    { monthsAgo: 9, digital: 4, other: 7 },
    { monthsAgo: 8, digital: 4, other: 8 },
    { monthsAgo: 7, digital: 4, other: 8 },
    { monthsAgo: 6, digital: 5, other: 8 },
    { monthsAgo: 5, digital: 5, other: 8 },
    { monthsAgo: 4, digital: 5, other: 8 },
    { monthsAgo: 3, digital: 5, other: 7 },
    { monthsAgo: 2, digital: 5, other: 7 },
    { monthsAgo: 1, digital: 7, other: 7 },
    { monthsAgo: 0, digital: 5, other: 9 }, // ditambah 10 tiket DIGITAL aktif bulan ini => lonjakan jelas > 25%!
  ];

  let ticketNum = 998;
  const nonDigitalCats: ComplaintCategory[] = ["FISIK", "AKADEMIK", "KOMUNIKASI", "TATA_KELOLA"];
  const weightedUnits = [
    "FSH", "FSH", "FITK", "FITK", "FST", "FST", "PUSTIPANDA", "FDIKOM",
    "FEB", "FISIP", "FPSI", "FU", "REKTORAT", "PLD", "PERPUS",
  ];

  for (const bucket of resolvedMonthlyCounts) {
    const items: ComplaintCategory[] = [
      ...Array(bucket.digital).fill("DIGITAL" as ComplaintCategory),
      ...Array(bucket.other)
        .fill(null)
        .map(() => pick(nonDigitalCats, rand)),
    ];

    for (let i = 0; i < items.length; i++) {
      const cat = items[i];
      const tpl =
        bucket.monthsAgo === 0 && cat === "DIGITAL" && i < 4
          ? COMPLAINT_TEMPLATES.DIGITAL[i % 4] // memastikan screen reader di 30 hari terakhir
          : pick(COMPLAINT_TEMPLATES[cat], rand);

      const maxDayInMonth = bucket.monthsAgo === 0 ? 24 : 27;
      const dayOffset = bucket.monthsAgo * 30 + 2 + Math.floor(rand() * maxDayInMonth);
      const createdAt = daysAgo(now, dayOffset, rand);
      // Rata-rata waktu penyelesaian ~3.2 hari (1..6 hari)
      const resolveDurationDays = pick([1, 2, 3, 3, 4, 4, 5], rand);
      const resolvedAt = new Date(createdAt.getTime() + resolveDurationDays * 86400000);
      const unitCode =
        cat === "DIGITAL" && rand() > 0.5
          ? pick(["PUSTIPANDA", "FSH", "FITK", "FST"], rand)
          : pick(weightedUnits, rand);
      const unitRec = unitRecords.get(unitCode) ?? unitRecords.get(allUnitCodes[0])!;

      const ai = classifyComplaint(`${tpl.summary}. ${tpl.description}`, 0);
      const ticketCode = `PGD-${String(ticketNum).padStart(4, "0")}`;
      ticketNum -= 1;

      const comp = await prisma.complaint.create({
        data: {
          ticketCode,
          summary: tpl.summary,
          description: tpl.description,
          category: cat,
          urgency: ai.urgency,
          status: "SELESAI",
          channel: pick(channels, rand),
          disabilityType: tpl.disability ?? pick(["TUNANETRA", "TUNARUNGU", "DAKSA", "NEURODIVERGEN"], rand),
          unitId: unitRec.id,
          createdAt,
          resolvedAt,
          aiCategory: ai.category,
          aiUrgency: ai.urgency,
          aiConfidence: ai.confidence,
        },
      });

      await prisma.complaintUpdate.create({
        data: {
          complaintId: comp.id,
          status: "SELESAI",
          note: "Perbaikan dan koordinasi telah dilaksanakan serta dikonfirmasi kepada pelapor.",
          actor: `Tim Layanan ${unitCode}`,
          createdAt: resolvedAt,
        },
      });
    }
  }
  console.log("[seed] 170 tiket pengaduan (23 aktif, 147 selesai) berhasil dibuat.");

  // 5. Survei Kepuasan (~320 respon selama 12 bulan)
  // Target rata-rata overall ≈ 84 (Fisik 78, Digital 76, Petugas 88, Akademik 85)
  const unitSatBias: Record<string, number> = {
    PERPUS: 8,
    PLD: 6,
    REKTORAT: 4,
    FST: 2,
    FPSI: 2,
    FEB: 1,
    FDIKOM: 0,
    FISIP: 0,
    PUSTIPANDA: -2,
    FU: -2,
    FITK: -3,
    FSH: -12,
  };
  const disabilityAll: DisabilityType[] = [
    "TUNANETRA",
    "TUNARUNGU",
    "DAKSA",
    "NEURODIVERGEN",
    "LAINNYA",
  ];

  let surveyCount = 0;
  for (let m = 11; m >= 0; m--) {
    const responsesInMonth = 26 + (m % 2); // ~318 total
    const timeTrend = (11 - m) * 0.45; // naik pelan sepanjang tahun
    for (let j = 0; j < responsesInMonth; j++) {
      const unitCode = pick(allUnitCodes, rand);
      const unitRec = unitRecords.get(unitCode)!;
      const bias = unitSatBias[unitCode] ?? 0;

      const fisik = clamp(76 + bias + timeTrend + (rand() * 10 - 5), 52, 98);
      const digital = clamp(74 + bias + timeTrend + (rand() * 10 - 5), 50, 98);
      const petugas = clamp(86 + bias * 0.6 + timeTrend * 0.8 + (rand() * 8 - 4), 60, 99);
      const akademik = clamp(83 + bias * 0.7 + timeTrend * 0.8 + (rand() * 8 - 4), 58, 99);
      const overall = clamp((fisik + digital + petugas + akademik) / 4 + 2, 54, 98);

      const comment =
        rand() > 0.55
          ? overall >= 82
            ? pick(SURVEY_COMMENTS_POSITIVE, rand)
            : pick(SURVEY_COMMENTS_CRITICAL, rand)
          : null;

      await prisma.satisfactionSurvey.create({
        data: {
          unitId: unitRec.id,
          disabilityType: pick(disabilityAll, rand),
          fisik,
          digital,
          petugas,
          akademik,
          overall,
          comment,
          submittedAt: daysAgo(now, m * 30 + Math.floor(rand() * 27) + 1, rand),
        },
      });
      surveyCount += 1;
    }
  }
  console.log(`[seed] ${surveyCount} respon survei kepuasan berhasil dibuat.`);

  // 6. MonthlyMetric (12 bulan × 12 unit)
  for (let m = 11; m >= 0; m--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1, 0, 0, 0, 0);
    // Rasio tepat waktu meningkat dari ~85% ke ~91%
    const targetRatio = 0.85 + ((11 - m) / 11) * 0.065;
    for (const u of UNITS_DATA) {
      const unitRec = unitRecords.get(u.code)!;
      const requests = u.type === "FAKULTAS" ? 18 + Math.floor(rand() * 14) : 14 + Math.floor(rand() * 12);
      const bias = u.code === "FSH" ? -0.06 : u.code === "PERPUS" ? 0.04 : 0;
      const onTime = clamp(requests * (targetRatio + bias + (rand() * 0.04 - 0.02)), 1, requests);
      const assistanceSessions =
        u.type === "FAKULTAS" ? 8 + Math.floor(rand() * 16) : 12 + Math.floor(rand() * 18);

      await prisma.monthlyMetric.create({
        data: {
          unitId: unitRec.id,
          month: monthDate,
          serviceRequests: requests,
          onTimeServices: onTime,
          assistanceSessions,
        },
      });
    }
  }
  console.log("[seed] 144 catatan metrik bulanan berhasil dibuat. Selesai!");
}

main()
  .catch((e) => {
    console.error("[seed] Gagal seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
