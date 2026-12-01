import { Accessibility, Building2, Wrench } from "lucide-react";
import { HorizontalBarList } from "@/components/charts";
import { ExportButtons } from "@/components/export-buttons";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getPhysicalAuditData } from "@/lib/data/audits";
import { parseFilters } from "@/lib/filters";
import {
  FACILITY_COMPONENT_LABELS,
  FACILITY_COMPONENT_ORDER,
  physicalScoreLevel,
} from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function PhysicalAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getPhysicalAuditData(filters);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
            <Accessibility className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>Audit Aksesibilitas Fisik</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Skor rata-rata keseluruhan{" "}
            <strong className="num text-slate-950">{data.overallScore}%</strong> ·{" "}
            <strong className="num text-slate-950">{data.matrix.length}</strong>{" "}
            gedung teraudit ·{" "}
            <strong className="num text-[#DC2626]">
              {data.priorityFixes.length}
            </strong>{" "}
            item di bawah ambang 75%
          </p>
        </div>
        <ExportButtons dataset="physical" printType="physical" compact />
      </div>

      <Panel>
        <PanelHeader
          title="Ringkasan per Komponen Fasilitas"
          description="Garis vertikal menunjukkan ambang kelayakan minimal 70%."
          icon={<Building2 className="h-4 w-4" />}
        />
        <HorizontalBarList
          showThresholdLine
          threshold={70}
          items={data.componentSummary.map((c) => ({
            label: c.label,
            value: c.score,
            valueLabel: `${c.score}% (${c.delta >= 0 ? "+" : ""}${c.delta}% vs lalu)`,
            tone: c.score >= 80 ? "success" : c.score >= 70 ? "brand" : "danger",
          }))}
        />
      </Panel>

      <Tabs defaultValue="priority">
        <TabsList aria-label="Pilih rincian audit fisik">
          <TabsTrigger value="priority">
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prioritas Perbaikan ({data.priorityFixes.length})</span>
          </TabsTrigger>
          <TabsTrigger value="matrix">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Matriks per Gedung ({data.matrix.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="priority">
          <Panel>
            <PanelHeader
              title="Daftar Prioritas Perbaikan"
              description="Komponen dengan skor terendah beserta temuan lapangan dan saran tindak lanjut."
            />
            {data.priorityFixes.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-600">
                Seluruh komponen pada filter aktif telah melampaui skor 75%.
              </p>
            ) : (
              <ol className="divide-y divide-slate-200 border-y border-slate-200">
                {data.priorityFixes.slice(0, 8).map((item, idx) => {
                  const lvl = physicalScoreLevel(item.score);
                  return (
                    <li key={item.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-bold text-slate-900">
                          <span className="num mr-1.5 text-[#1E3A8A]">
                            {idx + 1}.
                          </span>
                          {item.building} — {item.componentLabel}
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="num text-xs font-bold text-slate-900">
                            {item.score}%
                          </span>
                          <ToneBadge label={lvl.label} tone={lvl.tone} />
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.finding}</p>
                      <p className="mt-1 text-xs font-medium text-[#1E3A8A]">
                        Rekomendasi: {item.recommendation}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="matrix">
          <Panel>
            <PanelHeader
              title="Matriks Skor per Gedung"
              description="Perbandingan langsung kelayakan lima komponen di setiap gedung."
            />
            <div className="overflow-x-auto border-y border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Matriks skor audit aksesibilitas fisik per gedung
                </caption>
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="py-2.5 pr-4">
                      Gedung
                    </th>
                    {FACILITY_COMPONENT_ORDER.map((comp) => (
                      <th
                        key={comp}
                        scope="col"
                        className="px-3 py-2.5 text-right"
                      >
                        {FACILITY_COMPONENT_LABELS[comp]}
                      </th>
                    ))}
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Rata-rata
                    </th>
                    <th scope="col" className="py-2.5 pl-3">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.matrix.map((row) => {
                    const lvl = physicalScoreLevel(row.average);
                    const diff = row.average - row.prevAverage;
                    return (
                      <tr key={row.building} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-4">
                          <span className="font-semibold text-slate-900">
                            {row.building}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {row.unitName}
                          </span>
                        </td>
                        {FACILITY_COMPONENT_ORDER.map((comp) => {
                          const val = row.scores[comp];
                          return (
                            <td
                              key={comp}
                              className={`num px-3 py-2.5 text-right font-medium ${
                                val < 70
                                  ? "font-bold text-[#DC2626]"
                                  : val < 80
                                  ? "text-[#D97706]"
                                  : "text-slate-900"
                              }`}
                            >
                              {val}%
                            </td>
                          );
                        })}
                        <td className="num px-3 py-2.5 text-right font-bold text-slate-900">
                          {row.average}%
                          <span className="block text-[0.6875rem] font-normal text-slate-500">
                            ({diff >= 0 ? "+" : ""}
                            {diff}%)
                          </span>
                        </td>
                        <td className="py-2.5 pl-3">
                          <ToneBadge label={lvl.label} tone={lvl.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
