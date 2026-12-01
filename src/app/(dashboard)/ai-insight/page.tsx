import {
  BookOpen,
  Cpu,
  Layers,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { ExportButtons } from "@/components/export-buttons";
import { RecommendationList } from "@/components/recommendation-list";
import { RiskTable } from "@/components/risk-table";
import { ToneBadge } from "@/components/status-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { analyzeInclusiveData } from "@/lib/analytics";
import { buildAnalyzePayload } from "@/lib/data/insights-payload";
import { parseFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { COMPLAINT_CATEGORY_LABELS } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function AiInsightPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const payload = await buildAnalyzePayload(filters);
  const insights = analyzeInclusiveData(payload);

  const engineLabel = "Analitik In-Process (TypeScript)";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
            <Sparkles className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>AI Insight &amp; Analisis Risiko</span>
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>
                Mesin: <strong className="text-slate-900">{engineLabel}</strong>
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Diperbarui {formatDate(insights.generatedAt)}</span>
          </p>
        </div>
        <ExportButtons dataset="risk" compact />
      </div>

      <Tabs defaultValue="recommendations">
        <TabsList aria-label="Pilih bagian analitik AI">
          <TabsTrigger value="recommendations">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rekomendasi ({insights.recommendations.length})</span>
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
              description="Setiap rekomendasi disertai dasar metrik aktual, ambang batas, dan jumlah mahasiswa terdampak."
            />
            <RecommendationList items={insights.recommendations} />
          </Panel>
        </TabsContent>

        <TabsContent value="risk">
          <Panel>
            <PanelHeader
              title="Pemeringkatan Skor Risiko Unit"
              description="Kombinasi kepadatan tiket aktif, usia tiket, celah fisik, celah digital, dan celah kepuasan."
            />
            <RiskTable risks={insights.riskScores} />
          </Panel>
        </TabsContent>

        <TabsContent value="clusters">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <Panel>
              <PanelHeader
                title="Klaster Pengaduan Dominan"
                description="Kelompok pola keluhan yang sering muncul bersamaan."
              />
              {insights.clusters.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Belum ada pengaduan untuk diklasterisasi pada filter ini.
                </p>
              ) : (
                <ol className="divide-y divide-slate-200 border-y border-slate-200">
                  {insights.clusters.map((cl, idx) => (
                    <li key={cl.id} className="py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-bold text-slate-900">
                          #{idx + 1} · {cl.label}
                        </p>
                        <span className="num text-xs font-semibold text-[#1E3A8A]">
                          {cl.count} tiket (
                          {COMPLAINT_CATEGORY_LABELS[cl.dominantCategory]})
                        </span>
                      </div>
                      <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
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

            <Panel>
              <PanelHeader
                title="Deteksi Tren per Kategori"
                description="Perbandingan volume 2 bulan terakhir terhadap 2 bulan sebelumnya."
              />
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {insights.trends.map((tr) => (
                  <li key={tr.category} className="py-3.5">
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
                            className="h-4 w-4 text-[#15803D]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-heading text-sm font-bold text-slate-900">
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
                    <p className="mt-1 text-xs text-slate-600">{tr.narrative}</p>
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
            />
            <div className="space-y-5 text-sm text-slate-800">
              <div className="border-l-2 border-[#1E3A8A] pl-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1E3A8A]">
                  Formula Skor Risiko Unit
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {insights.methodology.formulaText}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">
                    Sumber Data Terintegrasi
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                    {insights.methodology.dataSources.map((src) => (
                      <li key={src}>{src}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-slate-900">
                    Keterbatasan &amp; Catatan Validasi
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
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
