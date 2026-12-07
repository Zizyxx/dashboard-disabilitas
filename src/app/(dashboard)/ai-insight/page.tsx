import {
  BookOpen,
  Cpu,
  Gavel,
  Layers,
  Lightbulb,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  AiRecommendationActionsView,
  ImprovementDecisionsList,
} from "@/components/ai-decisions-view";
import { ExportButtons } from "@/components/export-buttons";
import { RiskTable } from "@/components/risk-table";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { analyzeInclusiveData } from "@/lib/analytics";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { buildAnalyzePayload } from "@/lib/data/insights-payload";
import { getDecisionsAndReviews } from "@/lib/data/portal-store";
import { parseFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { COMPLAINT_CATEGORY_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function AiInsightPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePageAuth("ai:view");
  const params = await searchParams;
  const filters = parseFilters(params);
  const payload = await buildAnalyzePayload(filters);
  const insights = analyzeInclusiveData(payload);
  const { reviewedInsightIds, decisions } = getDecisionsAndReviews();
  const canManageDecisions = hasPermission(session.role, "decisions:manage");
  const canExport = hasPermission(session.role, "reports:export");

  const engineLabel = "Analitik In-Process (TypeScript)";

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            AI Insight &amp; Analisis Risiko
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>
                Mesin: <strong className="font-medium text-slate-900">{engineLabel}</strong>
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Diperbarui {formatDate(insights.generatedAt)}</span>
          </p>
        </div>
        {canExport && <ExportButtons dataset="risk" compact />}
      </div>

      <Tabs defaultValue="recommendations">
        <TabsList aria-label="Pilih bagian analitik AI">
          <TabsTrigger value="recommendations">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rekomendasi ({insights.recommendations.length})</span>
          </TabsTrigger>
          <TabsTrigger value="decisions">
            <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keputusan Perbaikan ({decisions.length})</span>
          </TabsTrigger>
          <TabsTrigger value="risk">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Skor Risiko Unit ({insights.riskScores.length})</span>
          </TabsTrigger>
          <TabsTrigger value="clusters">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Klaster &amp; Tren</span>
          </TabsTrigger>
          <TabsTrigger value="methodology">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Metodologi</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations">
          <Panel>
            <PanelHeader
              title="Rekomendasi Prioritas Perbaikan"
              description="Setiap insight AI bersifat saran; pimpinan atau pengelola dapat menandai sudah ditinjau dan menetapkan keputusan perbaikan."
              icon={<Lightbulb className="h-4 w-4" />}
            />
            <AiRecommendationActionsView
              recommendations={insights.recommendations}
              initialReviewedIds={reviewedInsightIds}
              canManageDecisions={canManageDecisions}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="decisions">
          <Panel>
            <PanelHeader
              title="Keputusan Perbaikan &amp; Pemantauan Pelaksanaan"
              description="Sesuai KeputusanPerbaikan.tetapkanPrioritas() dan pantauPelaksanaan()."
              icon={<Gavel className="h-4 w-4" />}
            />
            <ImprovementDecisionsList
              initialDecisions={decisions}
              canManageDecisions={canManageDecisions}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="risk">
          <Panel>
            <PanelHeader
              title="Pemeringkatan Skor Risiko Unit"
              description="Kombinasi kepadatan tiket aktif, usia tiket, celah fisik, celah digital, dan celah kepuasan."
              icon={<ShieldAlert className="h-4 w-4" />}
            />
            <RiskTable risks={insights.riskScores} />
          </Panel>
        </TabsContent>

        <TabsContent value="clusters">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-7">
              <PanelHeader
                title="Klaster Pengaduan Dominan"
                description="Kelompok pola keluhan yang sering muncul bersamaan."
                icon={<Layers className="h-4 w-4" />}
              />
              {insights.clusters.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                  Belum ada pengaduan untuk diklasterisasi pada filter ini.
                </p>
              ) : (
                <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                  {insights.clusters.map((cl, idx) => (
                    <li key={cl.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-semibold text-slate-950">
                          <span className="num mr-2 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]">
                            #{idx + 1}
                          </span>
                          {cl.label}
                        </p>
                        <span className="num rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
                          {cl.count} tiket ({COMPLAINT_CATEGORY_LABELS[cl.dominantCategory]})
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-slate-600">
                        {cl.sampleTickets.map((st) => (
                          <li key={st.ticketCode}>
                            <span className="num font-medium text-slate-800">
                              {st.ticketCode}
                            </span>{" "}
                            ({st.unitCode}): {st.summary}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel className="lg:col-span-5">
              <PanelHeader
                title="Deteksi Tren per Kategori"
                description="Perbandingan volume 2 bulan terakhir terhadap 2 bulan sebelumnya."
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {insights.trends.map((tr) => (
                  <li key={tr.category} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {tr.changePct >= 0 ? (
                          <TrendingUp
                            className={`h-4 w-4 ${
                              tr.rising ? "text-[#DC2626]" : "text-slate-600"
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <TrendingDown
                            className="h-4 w-4 text-[#047857]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-heading text-sm font-semibold text-slate-950">
                          {tr.label}
                        </span>
                      </div>
                      <ToneBadge
                        label={
                          tr.rising
                            ? `Naik Signifikan (+${tr.changePct}%)`
                            : tr.changePct > 0
                            ? `Naik (+${tr.changePct}%)`
                            : tr.changePct < 0
                            ? `Turun (${tr.changePct}%)`
                            : "Stabil (0%)"
                        }
                        tone={
                          tr.rising
                            ? "danger"
                            : tr.changePct < 0
                            ? "success"
                            : "warning"
                        }
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">{tr.narrative}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="methodology">
          <Panel>
            <PanelHeader
              title="Transparansi Rumus & Metodologi"
              description="Formula pembobotan risiko, sumber data terintegrasi, dan batasan analitik."
              icon={<BookOpen className="h-4 w-4" />}
            />
            <div className="space-y-5 text-[13px] text-slate-700">
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1E3A8A]">
                  Formula Skor Risiko Unit
                </p>
                <p className="mt-1.5 max-w-prose font-medium text-slate-950">
                  {insights.methodology.formulaText}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <h3 className="font-heading text-sm font-semibold text-slate-950">
                    Sumber Data Terintegrasi
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                    {insights.methodology.dataSources.map((src) => (
                      <li key={src}>{src}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <h3 className="font-heading text-sm font-semibold text-slate-950">
                    Keterbatasan &amp; Catatan Validasi
                  </h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                    {insights.methodology.limitations.map((lim) => (
                      <li key={lim}>{lim}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
