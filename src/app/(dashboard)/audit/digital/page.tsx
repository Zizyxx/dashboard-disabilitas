import { ClipboardList, MonitorCheck } from "lucide-react";
import { DigitalAuditCreateDialog } from "@/components/audit-create-dialogs";
import { AuditValidationActions } from "@/components/audit-validation-actions";
import { ExportButtons } from "@/components/export-buttons";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getDigitalAuditData } from "@/lib/data/audits";
import { getDemoDigitalSystemsList } from "@/lib/data/demo-store";
import { parseFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { digitalCriterionLevel } from "@/lib/labels";

export const dynamic = "force-dynamic";

function CriterionCell({ score }: { score: number }) {
  const lvl = digitalCriterionLevel(score);
  return (
    <div className="flex flex-col items-start gap-1">
      <ToneBadge label={lvl.label} tone={lvl.tone} />
      <span className="num text-xs text-slate-600">{score}/100</span>
    </div>
  );
}

export default async function DigitalAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePageAuth("audit:digital:view");
  const canWriteAudit = hasPermission(session.role, "audit:write");
  const canValidateAudit = hasPermission(session.role, "profile:verify");
  const canExport = hasPermission(session.role, "reports:export");
  const systems = canWriteAudit ? getDemoDigitalSystemsList() : [];
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getDigitalAuditData(filters);

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Audit Aksesibilitas Digital
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Rata-rata skor WCAG 2.1:{" "}
            <strong className="num text-slate-950">{data.avgOverall}/100</strong> ·{" "}
            <strong className="num text-slate-950">{data.rows.length}</strong>{" "}
            sistem &amp; portal teraudit
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canWriteAudit && <DigitalAuditCreateDialog systems={systems} />}
          {canExport && (
            <ExportButtons dataset="digital" printType="digital" compact />
          )}
        </div>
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
              icon={<MonitorCheck className="h-4 w-4" />}
            />
            <div
              role="region"
              aria-label="Skor audit aksesibilitas digital per sistem informasi kampus"
              tabIndex={0}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
            >
              <table className="min-w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Skor audit aksesibilitas digital per sistem informasi kampus
                </caption>
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5">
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
                    <th scope="col" className="px-3.5 py-2.5 text-right">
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
                      <tr
                        key={r.id}
                        className="transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
                      >
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-slate-900">{r.name}</p>
                          <p className="text-xs text-slate-600">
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
                        <td className="num px-3.5 py-3 text-right">
                          <span className="font-heading text-base font-semibold text-slate-950">
                            {r.overall}
                          </span>
                          <span className="block text-[11px] text-slate-600">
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
              icon={<ClipboardList className="h-4 w-4" />}
            />
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {data.rows.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-sm font-semibold text-slate-950">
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
                  <p className="mt-1.5 max-w-prose text-[13px] text-slate-700">
                    {r.findings}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Diaudit {formatDate(r.auditedAt)} · {r.auditor}
                  </p>
                  {r.evidenceRef && (
                    <p className="mt-1 text-[11px] text-slate-600">
                      Bukti pengujian: {r.evidenceRef}
                    </p>
                  )}
                  {r.validationNote && (
                    <p className="mt-1 text-[11px] text-slate-600">
                      Catatan validasi: {r.validationNote}
                    </p>
                  )}
                  <div className="mt-2.5">
                    <AuditValidationActions
                      type="digital"
                      auditId={r.auditId}
                      currentStatus={r.validationStatus}
                      canValidate={canValidateAudit}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
