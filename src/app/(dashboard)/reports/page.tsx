import { Suspense } from "react";
import {
  Building2,
  ChevronDown,
  Database,
  FileBarChart,
  FileText,
  MonitorCheck,
} from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { getDigitalAuditData, getPhysicalAuditData } from "@/lib/data/audits";
import { getOverviewData } from "@/lib/data/overview";
import { parseFilters } from "@/lib/filters";
import { PERIOD_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);

  const [overview, physical, digital] = await Promise.all([
    getOverviewData(filters),
    getPhysicalAuditData(filters),
    getDigitalAuditData(filters),
  ]);

  const reportCards = [
    {
      title: "Laporan Bulanan Layanan Inklusif",
      description:
        "Ringkasan 5 KPI utama, alert prioritas, skor risiko unit, pengaduan, kepuasan pengguna, dan rekomendasi AI.",
      summary: `${overview.kpis.totalStudents} mahasiswa · Kepuasan ${overview.kpis.satisfactionIndex}/100 · ${overview.kpis.activeComplaints} tiket aktif`,
      dataset: "monthly" as const,
      printType: "monthly" as const,
    },
    {
      title: "Laporan Audit Aksesibilitas Fisik",
      description:
        "Skor kelayakan Ramp, Lift, Toilet, Guiding Block, dan Ruang Layanan per gedung beserta daftar prioritas perbaikan.",
      summary: `Skor rata-rata ${physical.overallScore}% · ${physical.matrix.length} gedung · ${physical.priorityFixes.length} item perlu perbaikan`,
      dataset: "physical" as const,
      printType: "physical" as const,
    },
    {
      title: "Laporan Audit Aksesibilitas Digital",
      description:
        "Hasil inspeksi screen reader, navigasi keyboard, struktur heading, alt text, dan kontras sistem kampus.",
      summary: `Skor rata-rata ${digital.avgOverall}/100 · ${digital.rows.length} sistem teraudit`,
      dataset: "digital" as const,
      printType: "digital" as const,
    },
  ];

  const extraDatasets: {
    title: string;
    description: string;
    dataset: "students" | "complaints" | "satisfaction" | "risk";
  }[] = [
    {
      title: "Dataset Mahasiswa Disabilitas (Pseudonim)",
      description: "Sebaran fakultas, prodi, jenis disabilitas, dan pendampingan.",
      dataset: "students",
    },
    {
      title: "Dataset Tiket Pengaduan",
      description: "Seluruh tiket lengkap dengan kategori, urgensi, usia, dan status.",
      dataset: "complaints",
    },
    {
      title: "Dataset Indeks Kepuasan",
      description: "Skor per aspek layanan dan komentar kualitatif mahasiswa.",
      dataset: "satisfaction",
    },
    {
      title: "Dataset Skor Risiko Unit",
      description: "Rincian skor risiko gabungan 5 komponen per fakultas dan unit.",
      dataset: "risk",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
          <FileBarChart className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
          <span>Laporan &amp; Ekspor</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Seluruh unduhan CSV, Excel (.xlsx), dan tampilan cetak PDF mengikuti filter
          aktif: {PERIOD_LABELS[filters.period]}
          {filters.unit ? ` · Unit ${filters.unit}` : ""}
          {filters.disability ? ` · ${filters.disability}` : ""}.
        </p>
      </div>

      <Panel>
        <PanelHeader
          title="Laporan Terpadu"
          description="Pilih format unduhan atau buka halaman cetak untuk disimpan sebagai PDF."
          icon={<FileText className="h-4 w-4" />}
        />
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {reportCards.map((card) => {
            const Icon =
              card.dataset === "physical"
                ? Building2
                : card.dataset === "digital"
                ? MonitorCheck
                : FileText;
            return (
              <article
                key={card.dataset}
                className="flex flex-col justify-between gap-4 py-5 lg:flex-row lg:items-center"
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h3 className="font-heading text-base font-bold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600">{card.description}</p>
                    <p className="num text-xs font-medium text-[#1E3A8A]">
                      {card.summary}
                    </p>
                  </div>
                </div>
                <Suspense fallback={null}>
                  <ExportButtons dataset={card.dataset} printType={card.printType} />
                </Suspense>
              </article>
            );
          })}
        </div>
      </Panel>

      <details className="group border-t border-slate-200 pt-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-900 hover:text-[#1E3A8A]">
          <span className="inline-flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Dataset mentah tambahan untuk analisis lanjutan (CSV / Excel)</span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
          {extraDatasets.map((item) => (
            <article
              key={item.dataset}
              className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
            >
              <div>
                <h3 className="font-heading text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600">{item.description}</p>
              </div>
              <Suspense fallback={null}>
                <ExportButtons dataset={item.dataset} compact />
              </Suspense>
            </article>
          ))}
        </div>
      </details>
    </div>
  );
}
