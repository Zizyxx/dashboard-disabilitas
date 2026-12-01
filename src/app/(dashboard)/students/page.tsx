import { BarChart3, Building2, UserCheck, Users } from "lucide-react";
import { HorizontalBarList } from "@/components/charts";
import { ExportButtons } from "@/components/export-buttons";
import { StudentsDetailTable } from "@/components/students-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getStudentsData } from "@/lib/data/students";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getStudentsData(filters);

  const assistancePct =
    data.totalStudents > 0
      ? Math.round((data.totalNeedsAssistance / data.totalStudents) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
            <Users className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>Data Mahasiswa Disabilitas</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <strong className="num text-slate-950">{data.totalStudents}</strong>{" "}
            mahasiswa terdata (pseudonim) ·{" "}
            <strong className="num text-[#1E3A8A]">
              {data.totalNeedsAssistance} ({assistancePct}%)
            </strong>{" "}
            membutuhkan pendampingan ·{" "}
            <strong className="num text-slate-950">
              {data.facultyRecap.filter((f) => f.total > 0).length}
            </strong>{" "}
            fakultas
          </p>
        </div>
        <ExportButtons dataset="students" compact />
      </div>

      <Tabs defaultValue="recap">
        <TabsList aria-label="Pilih tampilan data mahasiswa">
          <TabsTrigger value="recap">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rekap Fakultas</span>
          </TabsTrigger>
          <TabsTrigger value="distribution">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Distribusi &amp; Pendampingan</span>
          </TabsTrigger>
          <TabsTrigger value="directory">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daftar Individu ({data.rows.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recap">
          <Panel>
            <PanelHeader
              title="Rekap Mahasiswa per Fakultas"
              description="Sebaran jenis disabilitas dan jumlah mahasiswa yang memerlukan pendampingan."
            />
            <div className="overflow-x-auto border-y border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Rekap mahasiswa penyandang disabilitas per fakultas
                </caption>
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="py-2.5 pr-4">
                      Fakultas
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Jumlah
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Tunanetra
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Tunarungu
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Daksa
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Neurodivergen
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Lainnya
                    </th>
                    <th scope="col" className="py-2.5 pl-3 text-right">
                      Butuh Pendampingan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.facultyRecap.map((f) => (
                    <tr key={f.unitCode} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4">
                        <span className="font-semibold text-slate-900">
                          {f.unitName}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {f.fullName}
                        </span>
                      </td>
                      <td className="num px-3 py-2.5 text-right font-bold text-slate-900">
                        {f.total}
                      </td>
                      <td className="num px-3 py-2.5 text-right">{f.TUNANETRA}</td>
                      <td className="num px-3 py-2.5 text-right">{f.TUNARUNGU}</td>
                      <td className="num px-3 py-2.5 text-right">{f.DAKSA}</td>
                      <td className="num px-3 py-2.5 text-right">
                        {f.NEURODIVERGEN}
                      </td>
                      <td className="num px-3 py-2.5 text-right">{f.LAINNYA}</td>
                      <td className="num py-2.5 pl-3 text-right font-semibold text-[#1E3A8A]">
                        {f.needsAssistance}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="distribution">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <Panel>
              <PanelHeader
                title="Distribusi per Jenis Disabilitas"
                description="Proporsi berdasarkan kategori kebutuhan."
              />
              <HorizontalBarList
                items={data.byDisability.map((d) => ({
                  label: d.label,
                  value: d.count,
                  max: Math.max(1, data.totalStudents),
                  valueLabel: `${d.count} (${d.pct}%)`,
                  tone: "brand",
                }))}
              />
            </Panel>

            <Panel>
              <PanelHeader
                title="Kebutuhan Pendampingan Dominan"
                description="Jenis dukungan dan alat bantu yang paling banyak diajukan."
              />
              <HorizontalBarList
                items={data.assistanceSummary.slice(0, 6).map((a) => ({
                  label: a.name,
                  value: a.count,
                  max: Math.max(1, data.totalNeedsAssistance),
                  valueLabel: `${a.count} mahasiswa`,
                  tone: "success",
                }))}
              />
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="directory">
          <Panel>
            <PanelHeader
              title="Daftar Mahasiswa (Pseudonim)"
              description="Identitas disamarkan menggunakan NIM pseudonim dan inisial demi etika riset."
            />
            <StudentsDetailTable rows={data.rows} />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
