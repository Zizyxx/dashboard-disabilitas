import { Building2, Wrench } from "lucide-react";
import { PhysicalAuditCreateDialog } from "@/components/audit-create-dialogs";
import { AuditValidationActions } from "@/components/audit-validation-actions";
import { HorizontalBarList } from "@/components/charts";
import { ExportButtons } from "@/components/export-buttons";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getPhysicalAuditData } from "@/lib/data/audits";
import { getDemoBuildingsList } from "@/lib/data/demo-store";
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
  const session = await requirePageAuth("audit:physical:view");
  const canWriteAudit = hasPermission(session.role, "audit:write");
  const canValidateAudit = hasPermission(session.role, "profile:verify");
  const canExport = hasPermission(session.role, "reports:export");
  const allBuildings = canWriteAudit ? getDemoBuildingsList() : [];
  const buildings =
    session.role === "PETUGAS_UNIT"
      ? allBuildings.filter((b) => b.unitCode === session.unitCode)
      : allBuildings;
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getPhysicalAuditData(filters);

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Audit Aksesibilitas Fisik
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Skor rata-rata keseluruhan{" "}
            <strong className="num text-slate-950">{data.overallScore}%</strong> ·{" "}
            <strong className="num text-slate-950">{data.matrix.length}</strong>{" "}
            gedung teraudit ·{" "}
            <strong className="num text-[#B91C1C]">
              {data.priorityFixes.length}
            </strong>{" "}
            item di bawah ambang 75%
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canWriteAudit && <PhysicalAuditCreateDialog buildings={buildings} />}
          {canExport && (
            <ExportButtons dataset="physical" printType="physical" compact />
          )}
        </div>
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
              icon={<Wrench className="h-4 w-4" />}
            />
            {data.priorityFixes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                Seluruh komponen pada filter aktif telah melampaui skor 75%.
              </p>
            ) : (
              <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {data.priorityFixes.slice(0, 8).map((item, idx) => {
                  const lvl = physicalScoreLevel(item.score);
                  return (
                    <li key={item.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-semibold text-slate-950">
                          <span className="num mr-2 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]">
                            #{idx + 1}
                          </span>
                          {item.building} — {item.componentLabel}
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="num text-xs font-semibold text-slate-900">
                            {item.score}%
                          </span>
                          <ToneBadge label={lvl.label} tone={lvl.tone} />
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">{item.finding}</p>
                      <p className="mt-1 text-xs font-medium text-[#1E3A8A]">
                        Rekomendasi: {item.recommendation}
                      </p>
                      {item.evidenceRef && (
                        <p className="mt-1 text-[11px] text-slate-600">
                          Bukti inspeksi: {item.evidenceRef}
                        </p>
                      )}
                      {item.validationNote && (
                        <p className="mt-1 text-[11px] text-slate-600">
                          Catatan validasi: {item.validationNote}
                        </p>
                      )}
                      <div className="mt-2.5">
                        <AuditValidationActions
                          type="physical"
                          auditId={item.id}
                          currentStatus={item.validationStatus}
                          canValidate={canValidateAudit}
                        />
                      </div>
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
              icon={<Building2 className="h-4 w-4" />}
            />
            <div
              role="region"
              aria-label="Matriks skor audit aksesibilitas fisik per gedung"
              tabIndex={0}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
            >
              <table className="min-w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Matriks skor audit aksesibilitas fisik per gedung
                </caption>
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5">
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
                    <th scope="col" className="px-3.5 py-2.5">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.matrix.map((row) => {
                    const lvl = physicalScoreLevel(row.average);
                    const diff = row.average - row.prevAverage;
                    return (
                      <tr
                        key={row.building}
                        className="transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
                      >
                        <td className="px-3.5 py-3">
                          <span className="font-semibold text-slate-900">
                            {row.building}
                          </span>
                          <span className="block text-xs text-slate-600">
                            {row.unitName}
                          </span>
                        </td>
                        {FACILITY_COMPONENT_ORDER.map((comp) => {
                          const val = row.scores[comp];
                          return (
                            <td
                              key={comp}
                              className={`num px-3 py-3 text-right font-medium ${
                                val < 70
                                  ? "font-semibold text-[#B91C1C]"
                                  : val < 80
                                  ? "text-[#B45309]"
                                  : "text-slate-900"
                              }`}
                            >
                              {val}%
                            </td>
                          );
                        })}
                        <td className="num px-3 py-3 text-right font-semibold text-slate-950">
                          {row.average}%
                          <span className="block text-[11px] font-normal text-slate-600">
                            ({diff >= 0 ? "+" : ""}
                            {diff}%)
                          </span>
                        </td>
                        <td className="px-3.5 py-3">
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
