import Link from "next/link";
import {
  Accessibility,
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  MessageSquareWarning,
  PieChart as PieChartIcon,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { ChartFigure } from "@/components/chart-figure";
import {
  CategoryBarChart,
  DisabilityDonutChart,
  HorizontalBarList,
  TrendLineChart,
} from "@/components/charts";
import { KpiStat } from "@/components/kpi-stat";
import { RiskTable } from "@/components/risk-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getOverviewData } from "@/lib/data/overview";
import { buildFilterQueryString, parseFilters } from "@/lib/filters";
import { formatDays, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePageAuth("dashboard:view");
  const canViewAi = hasPermission(session.role, "ai:view");
  const canViewStudents = hasPermission(session.role, "students:view");
  const params = await searchParams;
  const filters = parseFilters(params);
  const qs = buildFilterQueryString({
    period: filters.period,
    unit: filters.unit,
    disability: filters.disability,
    q: filters.q,
  });

  const data = await getOverviewData(filters);
  const { kpis, alerts } = data;

  const satisfactionStatus =
    kpis.satisfactionIndex >= 85
      ? "Memenuhi target"
      : kpis.satisfactionIndex >= 70
      ? "Mendekati target"
      : "Perlu peningkatan";

  return (
    <div className="space-y-6" data-sample="true">
      {/* Header Halaman Ringkas & Notice Prioritas */}
      <div className="space-y-3">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-heading text-xl font-semibold text-slate-950">
              Ringkasan Layanan Inklusif
            </h1>
            <p className="mt-0.5 text-[13px] text-slate-600">
              Pemantauan indikator kinerja layanan mahasiswa penyandang disabilitas di UIN Syarif Hidayatullah Jakarta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-white px-2 py-1 ring-1 ring-inset ring-slate-200">
              <Cpu className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
              <span>Analitik Terintegrasi</span>
            </span>
          </div>
        </div>

        {/* Semantic Alert Bar (left border hanya untuk alert semantik sesuai K6) */}
        <div
          role="region"
          aria-label="Perhatian prioritas"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-slate-200 border-l-2 border-l-[#DC2626] bg-white px-4 py-2.5 text-xs text-slate-700"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Perlu Perhatian:</span>
          </span>
          <Link
            href={`/complaints${qs}`}
            className="transition-colors duration-150 hover:text-[#1E3A8A] hover:underline motion-reduce:transition-none"
          >
            <strong className="num text-slate-950">{alerts.screenReaderComplaints}</strong>{" "}
            aduan screen reader (30 hari)
          </Link>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <Link
            href={`/audit/physical${qs}`}
            className="transition-colors duration-150 hover:text-[#1E3A8A] hover:underline motion-reduce:transition-none"
          >
            <strong className="num text-slate-950">{alerts.lowAccessLocations}</strong>{" "}
            gedung skor &lt; 70%
          </Link>
          <span className="text-slate-300" aria-hidden="true">·</span>
          {canViewAi ? (
            <Link
              href={`/ai-insight${qs}`}
              className="transition-colors duration-150 hover:text-[#1E3A8A] hover:underline motion-reduce:transition-none"
            >
              Respon rata-rata{" "}
              <strong className="num text-slate-950">{formatDays(alerts.avgResponseDays)}</strong>
            </Link>
          ) : (
            <span>
              Respon rata-rata{" "}
              <strong className="num text-slate-950">{formatDays(alerts.avgResponseDays)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Baris 1 — KPI Asimetris: 1 Lead Hero (2 kolom) + 4 Stat Cards */}
      <section
        aria-label="Indikator kinerja utama"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <KpiStat
          featured
          className="sm:col-span-2"
          label="Indeks Kepuasan Layanan"
          value={String(kpis.satisfactionIndex)}
          unitSuffix="/100"
          deltaText={`${kpis.satisfactionDelta >= 0 ? "+" : ""}${kpis.satisfactionDelta} poin`}
          sublabel="vs periode lalu"
          deltaDirection={
            kpis.satisfactionDelta > 0 ? "up" : kpis.satisfactionDelta < 0 ? "down" : "flat"
          }
          sentiment={kpis.satisfactionDelta >= 0 ? "positive" : "negative"}
          icon={<Star className="h-4 w-4 text-[#1E3A8A]" />}
          progress={{
            value: kpis.satisfactionIndex,
            target: 85,
            statusLabel: satisfactionStatus,
          }}
        />
        <KpiStat
          label="Mahasiswa Disabilitas"
          value={formatNumber(kpis.totalStudents)}
          deltaText={`+${kpis.newStudentsInPeriod} baru`}
          sublabel="periode ini"
          deltaDirection="up"
          sentiment="neutral"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiStat
          label="Fasilitas Aksesibel"
          value={`${kpis.physicalScore}%`}
          deltaText={`${kpis.physicalDelta >= 0 ? "+" : ""}${kpis.physicalDelta}%`}
          sublabel="vs audit lalu"
          deltaDirection={
            kpis.physicalDelta > 0 ? "up" : kpis.physicalDelta < 0 ? "down" : "flat"
          }
          sentiment={kpis.physicalDelta >= 0 ? "positive" : "negative"}
          icon={<Building2 className="h-4 w-4" />}
        />
        <KpiStat
          label="Pengaduan Aktif"
          value={formatNumber(kpis.activeComplaints)}
          deltaText={`${kpis.complaintsDeltaPct >= 0 ? "+" : ""}${kpis.complaintsDeltaPct}%`}
          sublabel="volume periode"
          deltaDirection={
            kpis.complaintsDeltaPct > 0
              ? "up"
              : kpis.complaintsDeltaPct < 0
              ? "down"
              : "flat"
          }
          sentiment={kpis.activeComplaints > 15 ? "negative" : "neutral"}
          icon={<MessageSquareWarning className="h-4 w-4" />}
        />
        <KpiStat
          label="Layanan Tepat Waktu"
          value={`${kpis.onTimeRate}%`}
          deltaText={`${kpis.onTimeDelta >= 0 ? "+" : ""}${kpis.onTimeDelta}%`}
          sublabel="vs periode lalu"
          deltaDirection={
            kpis.onTimeDelta > 0 ? "up" : kpis.onTimeDelta < 0 ? "down" : "flat"
          }
          sentiment={kpis.onTimeDelta >= 0 ? "positive" : "negative"}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </section>

      {/* Baris 2 — Hero Trend (7 col) + Analitik AI & Rekomendasi (5 col) */}
      <section
        aria-label="Tren kinerja utama dan rekomendasi AI"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <Panel className="lg:col-span-7">
          <PanelHeader
            title="Tren Kinerja Layanan Inklusif"
            description="Perkembangan bulanan kepuasan, ketepatan waktu, dan tingkat penyelesaian aduan."
            icon={<Activity className="h-4 w-4" />}
          />
          <ChartFigure
            compact
            title="Tren Kinerja Layanan Inklusif"
            summary={`Kepuasan ${kpis.satisfactionIndex}/100 · tepat waktu ${kpis.onTimeRate}%.`}
            columns={[
              { key: "month", label: "Bulan" },
              { key: "kepuasan", label: "Kepuasan (%)", align: "right" },
              { key: "tepatWaktu", label: "Tepat Waktu (%)", align: "right" },
              { key: "penyelesaian", label: "Penyelesaian (%)", align: "right" },
            ]}
            rows={data.trendSeries}
          >
            <TrendLineChart data={data.trendSeries} height={255} />
          </ChartFigure>
        </Panel>

        <Panel className="flex flex-col justify-between gap-4 bg-white lg:col-span-5">
          <div>
            <PanelHeader
              title="Analitik AI & Rekomendasi"
              description="Sintesis risiko, klaster keluhan, dan prioritas tindak lanjut."
              icon={<Sparkles className="h-4 w-4" />}
            />

            <div className="space-y-3">
              <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Sparkles className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                  <span>Temuan Utama</span>
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                  {data.aiHighlights.keyFindings.map((finding) => (
                    <li key={finding}>{finding}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  <span>Rekomendasi Prioritas</span>
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                  {data.topRecommendations.map((rec) => (
                    <li key={rec.id}>{rec.title}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {canViewAi && (
            <Link
              href={`/ai-insight${qs}`}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#172554] motion-reduce:transition-none"
            >
              <span>Lihat Analisis Detail</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </Panel>
      </section>

      {/* Baris 3 — Asimetris 5 / 4 / 3: Aksesibilitas Gedung, Jenis Disabilitas, Status Fasilitas */}
      <section
        aria-label="Aksesibilitas gedung, demografi disabilitas, dan status fasilitas"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Aksesibilitas Fisik per Gedung/Unit"
            description="Garis vertikal menandai ambang kelayakan 70%."
            icon={<Building2 className="h-4 w-4" />}
            actions={
              <Link
                href={`/audit/physical${qs}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] transition-colors duration-150 hover:underline motion-reduce:transition-none"
              >
                <span>Detail</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <HorizontalBarList
            showThresholdLine
            threshold={70}
            items={data.buildingSummary.slice(0, 5).map((b) => ({
              label: `${b.unitName} · ${b.building}`,
              value: b.avgScore,
              tone:
                b.avgScore >= 80
                  ? "success"
                  : b.avgScore >= 70
                  ? "brand"
                  : "danger",
            }))}
          />
        </Panel>

        <Panel className="lg:col-span-4">
          <PanelHeader
            title="Jenis Disabilitas Mahasiswa"
            description="Proporsi mahasiswa terdaftar per kategori."
            icon={<PieChartIcon className="h-4 w-4" />}
            actions={
              canViewStudents ? (
                <Link
                  href={`/students${qs}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] transition-colors duration-150 hover:underline motion-reduce:transition-none"
                >
                  <span>Detail</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : undefined
            }
          />
          <ChartFigure
            compact
            title="Jenis Disabilitas Mahasiswa"
            summary={`Total ${formatNumber(kpis.totalStudents)} mahasiswa terdaftar.`}
            columns={[
              { key: "label", label: "Jenis Disabilitas" },
              { key: "count", label: "Jumlah", align: "right" },
              { key: "pct", label: "Persentase (%)", align: "right" },
            ]}
            rows={data.disabilityDistribution.map((d) => ({
              label: d.label,
              count: d.count,
              pct: `${d.pct}%`,
            }))}
          >
            <DisabilityDonutChart
              data={data.disabilityDistribution}
              total={kpis.totalStudents}
              height={168}
            />
          </ChartFigure>
        </Panel>

        <Panel className="lg:col-span-3">
          <PanelHeader
            title="Status Fasilitas Ramah Disabilitas"
            description="Ketersediaan pada gedung teraudit."
            icon={<Accessibility className="h-4 w-4" />}
          />
          <ul className="space-y-3" role="list">
            {data.facilityStatus.map((item) => {
              const isOk = item.status === "ok";
              return (
                <li key={item.key} className="flex items-start gap-2.5">
                  <span
                    className={
                      isOk
                        ? "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                        : "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-[#B45309] ring-1 ring-inset ring-amber-600/20"
                    }
                    aria-hidden="true"
                  >
                    {isOk ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-slate-900">{item.label}</p>
                    <p className="num text-xs text-slate-600">{item.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </section>

      {/* Baris 4 — Asimetris 5 / 7: Pengaduan per Kategori & Tabel Layanan SLA */}
      <section
        aria-label="Kategori pengaduan dan pencapaian SLA layanan"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Pengaduan per Kategori"
            description="Distribusi volume aduan pada periode aktif."
            icon={<BarChart3 className="h-4 w-4" />}
            actions={
              <Link
                href={`/complaints${qs}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] transition-colors duration-150 hover:underline motion-reduce:transition-none"
              >
                <span>Detail</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <ChartFigure
            compact
            title="Pengaduan per Kategori"
            summary="Kategori dominan disorot dengan warna jangkar institusional."
            columns={[
              { key: "label", label: "Kategori" },
              { key: "count", label: "Jumlah", align: "right" },
            ]}
            rows={data.complaintsByCategory.map((c) => ({
              label: c.label,
              count: c.count,
            }))}
          >
            <CategoryBarChart data={data.complaintsByCategory} height={210} />
          </ChartFigure>
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHeader
            title="Layanan & SLA"
            description="Perbandingan target waktu layanan terhadap realisasi penyelesaian tiket."
            icon={<Clock className="h-4 w-4" />}
          />
          <div
            role="region"
            aria-label="Tabel kinerja pencapaian SLA layanan"
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-slate-200"
          >
            <table className="min-w-full border-collapse text-left text-[13px]">
              <caption className="sr-only">
                Kinerja pencapaian standar waktu layanan (SLA)
              </caption>
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5">
                    Layanan
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Target
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Realisasi
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.slaMetrics.map((row) => {
                  const isCompliant = row.status === "Sesuai";
                  return (
                    <tr
                      key={row.service}
                      className="transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {row.service}
                      </td>
                      <td className="num whitespace-nowrap px-4 py-3 text-slate-600">
                        {row.targetLabel}
                      </td>
                      <td className="num whitespace-nowrap px-4 py-3 font-semibold text-slate-950">
                        {formatDays(row.actualDays)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={
                            isCompliant
                              ? "inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                              : "inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                          }
                        >
                          {isCompliant ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          <span>{row.status}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </section>

      {/* Baris 5 — Progressive Disclosure: Skor Risiko Unit */}
      <details
        data-card="surface"
        className="group rounded-lg border border-slate-200 bg-white"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-slate-900 transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none">
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
            <span>
              Rincian Skor Risiko per Fakultas / Unit ({data.unitRisks.length})
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </summary>

        <div className="border-t border-slate-100 p-5">
          <RiskTable risks={data.unitRisks} />
        </div>
      </details>
    </div>
  );
}
