import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintTriggerButton } from "@/components/print-trigger-button";
import { requirePageAuth } from "@/lib/auth/server";
import { getDigitalAuditData, getPhysicalAuditData } from "@/lib/data/audits";
import { getOverviewData } from "@/lib/data/overview";
import { parseFilters } from "@/lib/filters";
import { formatDate, formatDecimal } from "@/lib/format";
import {
  digitalCriterionLevel,
  FACILITY_COMPONENT_LABELS,
  FACILITY_COMPONENT_ORDER,
  PERIOD_LABELS,
  physicalScoreLevel,
} from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ReportsPrintPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageAuth("reports:export");
  const params = await searchParams;
  const type =
    params.type === "physical" || params.type === "digital" ? params.type : "monthly";
  const filters = parseFilters(params);
  const nowStr = formatDate(new Date());

  const title =
    type === "physical"
      ? "Laporan Audit Aksesibilitas Fisik"
      : type === "digital"
      ? "Laporan Audit Aksesibilitas Digital"
      : "Laporan Bulanan Tata Kelola Layanan Inklusif";

  const [overview, physical, digital] = await Promise.all([
    type === "monthly" ? getOverviewData(filters) : Promise.resolve(null),
    type === "physical" ? getPhysicalAuditData(filters) : Promise.resolve(null),
    type === "digital" ? getDigitalAuditData(filters) : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-4xl bg-white p-6 text-slate-900 sm:p-10">
      <div className="no-print mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Pusat Laporan</span>
        </Link>
        <PrintTriggerButton />
      </div>

      {/* Kop Dokumen Resmi */}
      <header className="flex items-start gap-3.5 border-b-2 border-[#1E3A8A] pb-4">
        <Image
          src="/uin-logo.png"
          alt="Logo UIN Syarif Hidayatullah Jakarta"
          width={44}
          height={44}
          className="mt-0.5 h-11 w-11 shrink-0 object-contain"
          priority
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
            UIN Syarif Hidayatullah Jakarta • Sistem Monitoring Layanan Inklusif
          </p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-900">
            {title}
          </h1>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
            <span>Periode: {PERIOD_LABELS[filters.period]}</span>
            <span>Unit: {filters.unit ?? "Semua Fakultas & Unit"}</span>
            <span>Tanggal Cetak: {nowStr}</span>
            <span>Status Data: Simulasi Penelitian</span>
          </div>
        </div>
      </header>

      {type === "monthly" && overview && (
        <div className="mt-6 space-y-6">
          <section className="print-avoid-break">
            <h2 className="font-heading text-base font-bold text-slate-900">
              1. Ringkasan Indikator Kinerja Utama (KPI)
            </h2>
            <table className="mt-2 w-full border-collapse border border-slate-300 text-sm">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-300 px-3 py-2 text-left">Indikator</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Capaian</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Jumlah Mahasiswa Disabilitas</td>
                  <td className="num border border-slate-300 px-3 py-2 text-right font-bold">
                    {overview.kpis.totalStudents}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {overview.kpis.newStudentsInPeriod} terdaftar pada periode aktif
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Skor Fasilitas Fisik Aksesibel</td>
                  <td className="num border border-slate-300 px-3 py-2 text-right font-bold">
                    {overview.kpis.physicalScore}%
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {overview.alerts.lowAccessLocations} gedung skor di bawah 70%
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Indeks Kepuasan Layanan</td>
                  <td className="num border border-slate-300 px-3 py-2 text-right font-bold">
                    {overview.kpis.satisfactionIndex}/100
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    Perubahan {overview.kpis.satisfactionDelta >= 0 ? "+" : ""}
                    {overview.kpis.satisfactionDelta} poin
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Pengaduan Aktif</td>
                  <td className="num border border-slate-300 px-3 py-2 text-right font-bold">
                    {overview.kpis.activeComplaints} tiket
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    Rata-rata waktu respon {overview.alerts.avgResponseDays} hari
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Layanan Tepat Waktu</td>
                  <td className="num border border-slate-300 px-3 py-2 text-right font-bold">
                    {overview.kpis.onTimeRate}%
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    Sesuai target SLA layanan inklusif
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="print-avoid-break">
            <h2 className="font-heading text-base font-bold text-slate-900">
              2. Skor Risiko Unit & Fakultas
            </h2>
            <table className="mt-2 w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Unit</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Skor</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Level</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Aktif</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Fisik</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Digital</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Kepuasan</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Faktor Utama</th>
                </tr>
              </thead>
              <tbody>
                {overview.unitRisks.map((r) => (
                  <tr key={r.unitCode}>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      {r.shortName}
                    </td>
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                      {formatDecimal(r.score)}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{r.level}</td>
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right">
                      {r.rawMetrics.activeTickets}
                    </td>
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right">
                      {formatDecimal(r.rawMetrics.physicalAvg)}%
                    </td>
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right">
                      {formatDecimal(r.rawMetrics.digitalAvg)}
                    </td>
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right">
                      {formatDecimal(r.rawMetrics.satisfactionAvg)}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{r.topDriver}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="print-avoid-break">
            <h2 className="font-heading text-base font-bold text-slate-900">
              3. Rekomendasi Prioritas Perbaikan
            </h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs">
              {overview.topRecommendations.map((rec) => (
                <li key={rec.id}>
                  <strong>{rec.title}</strong> ({rec.priorityLevel} • Skor {rec.priorityScore}):{" "}
                  {rec.action}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {type === "physical" && physical && (
        <div className="mt-6 space-y-6">
          <section className="print-avoid-break">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Matriks Kelayakan Fasilitas Fisik (Skor Keseluruhan: {physical.overallScore}%)
            </h2>
            <table className="mt-2 w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Gedung</th>
                  {FACILITY_COMPONENT_ORDER.map((c) => (
                    <th key={c} className="border border-slate-300 px-2 py-2 text-right">
                      {FACILITY_COMPONENT_LABELS[c]}
                    </th>
                  ))}
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Rata-rata</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {physical.matrix.map((m) => (
                  <tr key={m.building}>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      {m.building}
                    </td>
                    {FACILITY_COMPONENT_ORDER.map((c) => (
                      <td key={c} className="num border border-slate-300 px-2 py-1.5 text-right">
                        {m.scores[c]}%
                      </td>
                    ))}
                    <td className="num border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                      {m.average}%
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">
                      {physicalScoreLevel(m.average).label}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="font-heading text-base font-bold text-slate-900">
              Daftar Prioritas Perbaikan (&lt; 75%)
            </h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs">
              {physical.priorityFixes.slice(0, 10).map((f) => (
                <li key={f.id}>
                  <strong>
                    {f.building} — {f.componentLabel} ({f.score}%)
                  </strong>
                  : {f.finding} Rekomendasi: {f.recommendation}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {type === "digital" && digital && (
        <div className="mt-6 space-y-6">
          <section className="print-avoid-break">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Rekap Skor Audit Aksesibilitas Digital (Rata-rata: {digital.avgOverall}/100)
            </h2>
            <table className="mt-2 w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Sistem</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Screen Reader</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Keyboard</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Alt Text</th>
                  <th className="border border-slate-300 px-2 py-2 text-right">Skor</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Temuan Utama</th>
                </tr>
              </thead>
              <tbody>
                {digital.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                      {r.name}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      {digitalCriterionLevel(r.screenReader).label} ({r.screenReader})
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      {digitalCriterionLevel(r.keyboard).label} ({r.keyboard})
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      {digitalCriterionLevel(r.altText).label} ({r.altText})
                    </td>
                    <td className="num border border-slate-300 px-2 py-1.5 text-right font-bold">
                      {r.overall}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">{r.findings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      <footer className="mt-8 border-t border-slate-300 pt-3 text-[11px] text-slate-500">
        Dicetak dari Dashboard Tata Kelola Layanan Inklusif Berbasis AI — UIN Syarif
        Hidayatullah Jakarta.
      </footer>
    </div>
  );
}
