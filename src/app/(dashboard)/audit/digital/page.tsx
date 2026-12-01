import { ClipboardList, MonitorCheck } from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDigitalAuditData } from "@/lib/data/audits";
import { parseFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { digitalCriterionLevel } from "@/lib/labels";

export const dynamic = "force-dynamic";

function CriterionCell({ score }: { score: number }) {
  const lvl = digitalCriterionLevel(score);
  return (
    <div className="flex flex-col items-start gap-0.5">
      <ToneBadge label={lvl.label} tone={lvl.tone} />
      <span className="num text-xs text-slate-500">{score}/100</span>
    </div>
  );
}

export default async function DigitalAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getDigitalAuditData(filters);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
            <MonitorCheck className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>Audit Aksesibilitas Digital</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rata-rata skor WCAG 2.1:{" "}
            <strong className="num text-slate-950">{data.avgOverall}/100</strong> ·{" "}
            <strong className="num text-slate-950">{data.rows.length}</strong>{" "}
            sistem &amp; portal teraudit
          </p>
        </div>
        <ExportButtons dataset="digital" printType="digital" compact />
      </div>

      <Tabs defaultValue="scores">
        <TabsList aria-label="Pilih rincian audit digital">
          <TabsTrigger value="scores">
            <MonitorCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Skor Sistem ({data.rows.length})</span>
          </TabsTrigger>
          <TabsTrigger value="findings">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Temuan Teknis</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scores">
          <Panel>
            <PanelHeader
              title="Evaluasi Sistem Informasi & Portal"
              description="Penilaian kompatibilitas screen reader, navigasi keyboard, alt text, struktur heading, dan kontras."
            />
            <div className="overflow-x-auto border-y border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Skor audit aksesibilitas digital per sistem informasi kampus
                </caption>
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="py-2.5 pr-4">
                      Sistem / Portal
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Screen Reader
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Keyboard
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Alt Text
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Heading &amp; Kontras
                    </th>
                    <th scope="col" className="py-2.5 pl-3 text-right">
                      Skor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.rows.map((r) => {
                    const headContrastAvg = Math.round(
                      (r.headingStructure + r.colorContrast) / 2
                    );
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">{r.name}</p>
                          <p className="text-xs text-slate-500">
                            {r.category} · {r.unitName}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <CriterionCell score={r.screenReader} />
                        </td>
                        <td className="px-3 py-3">
                          <CriterionCell score={r.keyboard} />
                        </td>
                        <td className="px-3 py-3">
                          <CriterionCell score={r.altText} />
                        </td>
                        <td className="px-3 py-3">
                          <CriterionCell score={headContrastAvg} />
                        </td>
                        <td className="num py-3 pl-3 text-right">
                          <span className="font-heading text-lg font-bold text-slate-950">
                            {r.overall}
                          </span>
                          <span className="block text-[0.6875rem] text-slate-500">
                            {r.delta >= 0 ? "+" : ""}
                            {r.delta} vs lalu
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="findings">
          <Panel>
            <PanelHeader
              title="Catatan Temuan Teknis"
              description="Ringkasan kendala aksesibilitas digital per aplikasi."
            />
            <ul className="divide-y divide-slate-200 border-y border-slate-200">
              {data.rows.map((r) => (
                <li key={r.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-sm font-bold text-slate-900">
                      {r.name}
                    </p>
                    <ToneBadge
                      label={`${r.overall}/100`}
                      tone={
                        r.overall >= 85
                          ? "success"
                          : r.overall >= 70
                          ? "warning"
                          : "danger"
                      }
                    />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">{r.findings}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Diaudit {formatDate(r.auditedAt)} · {r.auditor}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
