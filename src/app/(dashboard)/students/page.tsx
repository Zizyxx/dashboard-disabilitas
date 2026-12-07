import { BarChart3, Building2, ShieldCheck, UserCheck, Users } from "lucide-react";
import { HorizontalBarList } from "@/components/charts";
import { ExportButtons } from "@/components/export-buttons";
import { ProfileVerificationList } from "@/components/profile-verification-list";
import { StudentsDetailTable } from "@/components/students-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { listDisabilityProfiles } from "@/lib/data/portal-store";
import { getStudentsData } from "@/lib/data/students";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePageAuth("students:view");
  const params = await searchParams;
  const filters = parseFilters(params);
  const data = await getStudentsData(filters);

  const canVerifyProfile = hasPermission(session.role, "profile:verify");
  const canExport = hasPermission(session.role, "reports:export");
  const profiles = canVerifyProfile ? listDisabilityProfiles() : [];
  const pendingProfilesCount = profiles.filter(
    (p) => p.verificationStatus === "MENUNGGU_VERIFIKASI"
  ).length;

  const assistancePct =
    data.totalStudents > 0
      ? Math.round((data.totalNeedsAssistance / data.totalStudents) * 100)
      : 0;

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Data Mahasiswa Disabilitas
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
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
        {canExport && <ExportButtons dataset="students" compact />}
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
          {canVerifyProfile && (
            <TabsTrigger value="verify">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verifikasi Profil ({pendingProfilesCount} menunggu)</span>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="recap">
          <Panel>
            <PanelHeader
              title="Rekap Mahasiswa per Fakultas"
              description="Sebaran jenis disabilitas dan jumlah mahasiswa yang memerlukan pendampingan."
              icon={<Users className="h-4 w-4" />}
            />
            <div
              role="region"
              aria-label="Rekap mahasiswa penyandang disabilitas per fakultas"
              tabIndex={0}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
            >
              <table className="min-w-full border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Rekap mahasiswa penyandang disabilitas per fakultas
                </caption>
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5">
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
                    <th scope="col" className="px-3.5 py-2.5 text-right">
                      Butuh Pendampingan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.facultyRecap.map((f) => (
                    <tr
                      key={f.unitCode}
                      className="transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
                    >
                      <td className="px-3.5 py-3">
                        <span className="font-semibold text-slate-900">
                          {f.unitName}
                        </span>
                        <span className="block text-xs text-slate-600">
                          {f.fullName}
                        </span>
                      </td>
                      <td className="num px-3 py-3 text-right font-semibold text-slate-950">
                        {f.total}
                      </td>
                      <td className="num px-3 py-3 text-right text-slate-800">{f.TUNANETRA}</td>
                      <td className="num px-3 py-3 text-right text-slate-800">{f.TUNARUNGU}</td>
                      <td className="num px-3 py-3 text-right text-slate-800">{f.DAKSA}</td>
                      <td className="num px-3 py-3 text-right text-slate-800">
                        {f.NEURODIVERGEN}
                      </td>
                      <td className="num px-3 py-3 text-right text-slate-800">{f.LAINNYA}</td>
                      <td className="num px-3.5 py-3 text-right font-semibold text-[#1E3A8A]">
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
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-5">
              <PanelHeader
                title="Distribusi per Jenis Disabilitas"
                description="Proporsi berdasarkan kategori kebutuhan."
                icon={<BarChart3 className="h-4 w-4" />}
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

            <Panel className="lg:col-span-7">
              <PanelHeader
                title="Kebutuhan Pendampingan Dominan"
                description="Jenis dukungan dan alat bantu yang paling banyak diajukan."
                icon={<UserCheck className="h-4 w-4" />}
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
              icon={<UserCheck className="h-4 w-4" />}
            />
            <StudentsDetailTable rows={data.rows} />
          </Panel>
        </TabsContent>

        {canVerifyProfile && (
          <TabsContent value="verify">
            <Panel>
              <PanelHeader
                title="Verifikasi Profil Disabilitas & Preferensi Akses"
                description="Sesuai ProfilDisabilitas.verifikasiProfil(): tinjau kebutuhan akses yang diajukan pengguna."
                icon={<ShieldCheck className="h-4 w-4" />}
              />
              <ProfileVerificationList initialProfiles={profiles} />
            </Panel>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
