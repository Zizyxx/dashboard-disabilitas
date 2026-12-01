import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Info,
  LayoutDashboard,
  Lightbulb,
  MessageSquareWarning,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import { ChartFigure } from "@/components/chart-figure";
import { HorizontalBarList, TrendLineChart } from "@/components/charts";
import { KpiStat } from "@/components/kpi-stat";
import { RiskTable } from "@/components/risk-table";
import { RiskBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { getOverviewData } from "@/lib/data/overview";
import { buildFilterQueryString, parseFilters } from "@/lib/filters";
import { formatDays, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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

  return (
    <div className="space-y-8">
      {/* Tajuk Halaman & Peringatan Ringkas Satu Baris */}
      <div className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
              <LayoutDashboard className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
              <span>Ringkasan Layanan Inklusif</span>
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Pemantauan indikator kinerja layanan mahasiswa penyandang disabilitas.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Cpu className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Analitik Terintegrasi</span>
          </span>
        </div>

        {/* Inline Notice (menggantikan 3 kartu alert warna-warni) */}
        <div
          role="region"
          aria-label="Perhatian prioritas"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 border-l-2 border-[#DC2626] bg-slate-50/70 px-4 py-2.5 text-xs text-slate-700"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <AlertTriangle className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
            <span>Perhatian:</span>
          </span>
          <Link href={`/complaints${qs}`} className="hover:text-[#1E3A8A] hover:underline">
            <strong className="num text-slate-950">{alerts.screenReaderComplaints}</strong>{" "}
            aduan screen reader (30 hari)
          </Link>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <Link href={`/audit/physical${qs}`} className="hover:text-[#1E3A8A] hover:underline">
            <strong className="num text-slate-950">{alerts.lowAccessLocations}</strong>{" "}
            gedung skor &lt; 70%
          </Link>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <Link href={`/ai-insight${qs}`} className="hover:text-[#1E3A8A] hover:underline">
            Respon rata-rata{" "}
            <strong className="num text-slate-950">{formatDays(alerts.avgResponseDays)}</strong>
          </Link>
        </div>
      </div>

      {/* Strip 5 KPI dalam 1 grid bergaris tipis */}
      <section
        aria-label="Indikator kinerja utama"
        className="grid grid-cols-2 border-y border-slate-200 divide-y divide-slate-200 sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0 lg:divide-x"
      >
        <KpiStat
          label="Mahasiswa Disabilitas"
          value={formatNumber(kpis.totalStudents)}
          deltaText={`${kpis.newStudentsInPeriod} baru periode ini`}
          deltaDirection="up"
          sentiment="neutral"
          icon={<Users className="h-3.5 w-3.5" />}
        />
        <KpiStat
          label="Fasilitas Aksesibel"
          value={`${kpis.physicalScore}%`}
          deltaText={`${kpis.physicalDelta >= 0 ? "+" : ""}${kpis.physicalDelta}% vs lalu`}
          deltaDirection={kpis.physicalDelta > 0 ? "up" : kpis.physicalDelta < 0 ? "down" : "flat"}
          sentiment={kpis.physicalDelta >= 0 ? "positive" : "negative"}
          icon={<Building2 className="h-3.5 w-3.5" />}
        />
        <KpiStat
          label="Indeks Kepuasan"
          value={String(kpis.satisfactionIndex)}
          unitSuffix="/100"
          deltaText={`${kpis.satisfactionDelta >= 0 ? "+" : ""}${kpis.satisfactionDelta} poin`}
          deltaDirection={kpis.satisfactionDelta > 0 ? "up" : kpis.satisfactionDelta < 0 ? "down" : "flat"}
          sentiment={kpis.satisfactionDelta >= 0 ? "positive" : "negative"}
          icon={<Star className="h-3.5 w-3.5" />}
        />
        <KpiStat
          label="Pengaduan Aktif"
          value={formatNumber(kpis.activeComplaints)}
          deltaText={`${kpis.complaintsDeltaPct >= 0 ? "+" : ""}${kpis.complaintsDeltaPct}% volume`}
          deltaDirection={kpis.complaintsDeltaPct > 0 ? "up" : kpis.complaintsDeltaPct < 0 ? "down" : "flat"}
          sentiment={kpis.activeComplaints > 15 ? "negative" : "neutral"}
          icon={<MessageSquareWarning className="h-3.5 w-3.5" />}
        />
        <KpiStat
          label="Layanan Tepat Waktu"
          value={`${kpis.onTimeRate}%`}
          deltaText={`${kpis.onTimeDelta >= 0 ? "+" : ""}${kpis.onTimeDelta}% vs lalu`}
          deltaDirection={kpis.onTimeDelta > 0 ? "up" : kpis.onTimeDelta < 0 ? "down" : "flat"}
          sentiment={kpis.onTimeDelta >= 0 ? "positive" : "negative"}
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
        />
      </section>

      {/* Konten Utama: Tren & 3 Prioritas Tindakan */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <Panel className="lg:col-span-7">
          <PanelHeader
            title="Tren Kinerja Layanan"
            description="Kepuasan, ketepatan waktu, dan penyelesaian pengaduan."
            icon={<Activity className="h-4 w-4" />}
          />
          <ChartFigure
            title="Tren Kinerja Layanan Inklusif"
            summary={`Perkembangan bulanan kepuasan (${kpis.satisfactionIndex}/100) dan ketepatan waktu layanan (${kpis.onTimeRate}%).`}
            columns={[
              { key: "month", label: "Bulan" },
              { key: "kepuasan", label: "Kepuasan (%)", align: "right" },
              { key: "tepatWaktu", label: "Tepat Waktu (%)", align: "right" },
              { key: "penyelesaian", label: "Penyelesaian (%)", align: "right" },
            ]}
            rows={data.trendSeries}
          >
            <TrendLineChart data={data.trendSeries} height={240} />
          </ChartFigure>
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Prioritas Tindakan"
            description="Rekomendasi teratas berbasis bukti data."
            icon={<Lightbulb className="h-4 w-4" />}
            actions={
              <Link
                href={`/ai-insight${qs}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
              >
                <span>Semua AI Insight</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <ol className="divide-y divide-slate-200 border-b border-slate-200">
            {data.topRecommendations.map((rec, i) => (
              <li key={rec.id} className="py-3.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="num mr-1.5 text-[#1E3A8A]">{i + 1}.</span>
                    {rec.title}
                  </p>
                  <RiskBadge level={rec.priorityLevel} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {rec.action}
                </p>
                {rec.evidence[0] && (
                  <details className="mt-1.5 text-xs text-slate-600">
                    <summary className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#1E3A8A] hover:underline">
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Dasar metrik</span>
                    </summary>
                    <p className="mt-1 border-l-2 border-slate-200 pl-2.5">
                      {rec.evidence[0].metric}:{" "}
                      <strong className="num text-[#DC2626]">
                        {rec.evidence[0].value}
                      </strong>{" "}
                      (ambang {rec.evidence[0].threshold})
                    </p>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      {/* Progressive Disclosure: Rincian Unit & Demografi Disabilitas */}
      <details className="group border-t border-slate-200 pt-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-900 hover:text-[#1E3A8A]">
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>
              Lihat rincian risiko unit ({data.unitRisks.length}), audit gedung, &amp;
              sebaran disabilitas
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-6 space-y-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <Panel>
              <PanelHeader
                title="Aksesibilitas Fisik per Gedung"
                description="Garis vertikal menandai ambang standar 70%."
                icon={<Building2 className="h-4 w-4" />}
                actions={
                  <Link
                    href={`/audit/physical${qs}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    <span>Detail</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              <HorizontalBarList
                showThresholdLine
                threshold={70}
                items={data.buildingSummary.slice(0, 6).map((b) => ({
                  label: `${b.unitName} (${b.building})`,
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

            <Panel>
              <PanelHeader
                title="Sebaran Jenis Disabilitas"
                description="Distribusi mahasiswa penyandang disabilitas."
                icon={<Users className="h-4 w-4" />}
                actions={
                  <Link
                    href={`/students${qs}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    <span>Detail</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              <HorizontalBarList
                items={data.disabilityDistribution.map((d) => ({
                  label: d.label,
                  value: d.count,
                  max: Math.max(1, kpis.totalStudents),
                  valueLabel: `${d.count} (${d.pct}%)`,
                  tone: "brand",
                }))}
              />
            </Panel>
          </div>

          <Panel>
            <PanelHeader
              title="Skor Risiko per Fakultas / Unit"
              description="Ringkasan kepadatan aduan, usia tiket, audit fisik, audit digital, dan kepuasan."
              icon={<ShieldAlert className="h-4 w-4" />}
            />
            <RiskTable risks={data.unitRisks} />
          </Panel>
        </div>
      </details>
    </div>
  );
}
