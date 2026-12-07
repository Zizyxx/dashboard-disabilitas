import { NextRequest, NextResponse } from "next/server";
import { analyzeInclusiveData } from "@/lib/analytics";
import { requireApiAuth } from "@/lib/auth/server";
import { getDigitalAuditData, getPhysicalAuditData } from "@/lib/data/audits";
import { getComplaintsAndSatisfactionData } from "@/lib/data/complaints";
import { buildAnalyzePayload } from "@/lib/data/insights-payload";
import { getOverviewData } from "@/lib/data/overview";
import { getStudentsData } from "@/lib/data/students";
import { toCsv } from "@/lib/export/csv";
import { toXlsxBuffer, type ExcelSheetInput } from "@/lib/export/xlsx";
import { parseFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { DISABILITY_LABELS } from "@/lib/labels";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

const ALLOWED_DATASETS = new Set([
  "students",
  "complaints",
  "physical",
  "digital",
  "satisfaction",
  "risk",
  "monthly",
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ dataset: string }> }
) {
  const auth = await requireApiAuth(req, "reports:export");
  if ("error" in auth) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`export-get:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan ekspor. Coba sebentar lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { dataset } = await context.params;
  if (!ALLOWED_DATASETS.has(dataset)) {
    return NextResponse.json({ error: "Dataset ekspor tidak ditemukan" }, { status: 404 });
  }

  const format = req.nextUrl.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const filters = parseFilters(req.nextUrl.searchParams);
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `laporan-${dataset}-${dateTag}.${format}`;

  let sheets: ExcelSheetInput[] = [];

  if (dataset === "students") {
    const data = await getStudentsData(filters);
    sheets = [
      {
        name: "Data Mahasiswa",
        headers: [
          "NIM (Pseudonim)",
          "Inisial",
          "L/P",
          "Unit/Fakultas",
          "Program Studi",
          "Angkatan",
          "Jenis Disabilitas",
          "Butuh Pendampingan",
          "Kebutuhan Pendampingan",
        ],
        rows: data.rows.map((r) => [
          r.nim,
          r.initials,
          r.gender,
          r.unitName,
          r.programStudi,
          r.cohortYear,
          r.disabilityLabel,
          r.needsAssistance ? "Ya" : "Tidak",
          r.assistanceTypes.join("; ") || "-",
        ]),
      },
      {
        name: "Rekap Fakultas",
        headers: [
          "Fakultas",
          "Total",
          DISABILITY_LABELS.TUNANETRA,
          DISABILITY_LABELS.TUNARUNGU,
          DISABILITY_LABELS.DAKSA,
          DISABILITY_LABELS.NEURODIVERGEN,
          DISABILITY_LABELS.LAINNYA,
          "Butuh Pendampingan",
        ],
        rows: data.facultyRecap.map((f) => [
          f.unitName,
          f.total,
          f.TUNANETRA,
          f.TUNARUNGU,
          f.DAKSA,
          f.NEURODIVERGEN,
          f.LAINNYA,
          f.needsAssistance,
        ]),
      },
    ];
  } else if (dataset === "complaints") {
    const data = await getComplaintsAndSatisfactionData(filters);
    sheets = [
      {
        name: "Pengaduan",
        headers: [
          "ID Tiket",
          "Kategori",
          "Ringkasan",
          "Unit",
          "Jenis Disabilitas",
          "Urgensi",
          "Usia (Hari)",
          "Status",
          "Kanal",
          "Tanggal Masuk",
        ],
        rows: data.tickets.map((t) => [
          t.ticketCode,
          t.categoryLabel,
          t.summary,
          t.unitName,
          t.disabilityLabel,
          t.urgencyLabel,
          t.ageDays,
          t.statusLabel,
          t.channel,
          formatDate(t.createdAt),
        ]),
      },
    ];
  } else if (dataset === "physical") {
    const data = await getPhysicalAuditData(filters);
    sheets = [
      {
        name: "Audit Fisik",
        headers: [
          "Gedung",
          "Unit",
          "Komponen",
          "Skor (%)",
          "Skor Sebelumnya (%)",
          "Temuan",
          "Rekomendasi",
          "Tanggal Audit",
        ],
        rows: data.allItems.map((it) => [
          it.building,
          it.unitName,
          it.componentLabel,
          it.score,
          it.prevScore,
          it.finding,
          it.recommendation,
          formatDate(it.auditedAt),
        ]),
      },
    ];
  } else if (dataset === "digital") {
    const data = await getDigitalAuditData(filters);
    sheets = [
      {
        name: "Audit Digital",
        headers: [
          "Sistem",
          "Kategori",
          "Unit Pengelola",
          "Screen Reader",
          "Keyboard",
          "Struktur Heading",
          "Alt Text",
          "Kontras Warna",
          "Skor Total",
          "Temuan Utama",
          "Tanggal Audit",
        ],
        rows: data.rows.map((r) => [
          r.name,
          r.category,
          r.unitName,
          r.screenReader,
          r.keyboard,
          r.headingStructure,
          r.altText,
          r.colorContrast,
          r.overall,
          r.findings,
          formatDate(r.auditedAt),
        ]),
      },
    ];
  } else if (dataset === "satisfaction") {
    const data = await getComplaintsAndSatisfactionData(filters);
    sheets = [
      {
        name: "Indeks Kepuasan",
        headers: ["Aspek Layanan", "Skor (0-100)", "Jumlah Responden"],
        rows: [
          ["Indeks Keseluruhan", data.satisfaction.overall, data.satisfaction.respondentCount],
          ...data.satisfaction.aspects.map((a) => [
            a.label,
            a.score,
            data.satisfaction.respondentCount,
          ]),
        ],
      },
      {
        name: "Komentar Pengguna",
        headers: ["Unit", "Jenis Disabilitas", "Skor", "Komentar", "Tanggal"],
        rows: data.satisfaction.comments.map((c) => [
          c.unitName,
          c.disabilityLabel,
          c.overall,
          c.comment,
          formatDate(c.submittedAt),
        ]),
      },
    ];
  } else if (dataset === "risk") {
    const payload = await buildAnalyzePayload(filters);
    const insights = analyzeInclusiveData(payload);
    sheets = [
      {
        name: "Skor Risiko Unit",
        headers: [
          "Kode Unit",
          "Nama Unit",
          "Skor Risiko",
          "Level Risiko",
          "Tiket Aktif",
          "Usia Rata-rata (Hari)",
          "Audit Fisik",
          "Audit Digital",
          "Kepuasan",
          "Faktor Utama",
        ],
        rows: insights.riskScores.map((r) => [
          r.unitCode,
          r.unitName,
          r.score,
          r.level,
          r.rawMetrics.activeTickets,
          r.rawMetrics.avgActiveAgeDays,
          r.rawMetrics.physicalAvg,
          r.rawMetrics.digitalAvg,
          r.rawMetrics.satisfactionAvg,
          r.topDriver,
        ]),
      },
    ];
  } else {
    // monthly: gabungan ringkasan bulanan
    const [overview, payload] = await Promise.all([
      getOverviewData(filters),
      buildAnalyzePayload(filters),
    ]);
    const insights = analyzeInclusiveData(payload);
    sheets = [
      {
        name: "Ringkasan KPI",
        headers: ["Indikator", "Nilai", "Keterangan"],
        rows: [
          ["Jumlah Mahasiswa Disabilitas", overview.kpis.totalStudents, "Total terdata pada filter aktif"],
          ["Skor Fasilitas Aksesibel", `${overview.kpis.physicalScore}%`, `Perubahan ${overview.kpis.physicalDelta >= 0 ? "+" : ""}${overview.kpis.physicalDelta}% vs periode lalu`],
          ["Indeks Kepuasan Layanan", `${overview.kpis.satisfactionIndex}/100`, `Perubahan ${overview.kpis.satisfactionDelta >= 0 ? "+" : ""}${overview.kpis.satisfactionDelta} poin`],
          ["Pengaduan Aktif", overview.kpis.activeComplaints, `Keluhan screen reader 30 hari: ${overview.alerts.screenReaderComplaints}`],
          ["Layanan Tepat Waktu", `${overview.kpis.onTimeRate}%`, `Rata-rata respon: ${overview.alerts.avgResponseDays} hari`],
        ],
      },
      {
        name: "Skor Risiko Unit",
        headers: ["Unit", "Skor Risiko", "Level", "Tiket Aktif", "Audit Fisik", "Audit Digital", "Kepuasan", "Faktor Dominan"],
        rows: insights.riskScores.map((r) => [
          r.shortName,
          r.score,
          r.level,
          r.rawMetrics.activeTickets,
          r.rawMetrics.physicalAvg,
          r.rawMetrics.digitalAvg,
          r.rawMetrics.satisfactionAvg,
          r.topDriver,
        ]),
      },
      {
        name: "Rekomendasi Prioritas",
        headers: ["Judul", "Unit", "Dimensi", "Skor Prioritas", "Level", "Mahasiswa Terdampak", "Rekomendasi Aksi"],
        rows: insights.recommendations.map((rec) => [
          rec.title,
          rec.unitName ?? "Seluruh Unit",
          rec.dimension,
          rec.priorityScore,
          rec.priorityLevel,
          rec.affectedStudents,
          rec.action,
        ]),
      },
    ];
  }

  if (format === "xlsx") {
    const buffer = await toXlsxBuffer(sheets, `Laporan ${dataset}`);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  }

  const primary = sheets[0];
  const csv = toCsv(primary.headers, primary.rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
