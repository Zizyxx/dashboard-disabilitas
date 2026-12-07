"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, HandHelping, MessageSquare, ThumbsUp } from "lucide-react";
import {
  ASSISTANCE_STATUS_LABELS,
  type AssistanceRequestItem,
  type AssistanceStatusKey,
} from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import { COMPLAINT_CATEGORY_LABELS } from "@/lib/labels";
import { ChartFigure } from "./chart-figure";
import { HorizontalBarList, SingleAreaTrendChart } from "./charts";
import {
  ComplaintCreateDialog,
  ComplaintManageDialog,
  type TicketRow,
  type UnitOption,
} from "./complaint-dialogs";
import { DataTable } from "./data-table";
import { ExportButtons } from "./export-buttons";
import { TicketStatusBadge, UrgencyBadge } from "./status-badge";
import { Button } from "./ui/button";
import { Input } from "./ui/form-primitives";
import { Panel, PanelHeader } from "./ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

function buildTicketColumns(
  canManage: boolean,
  restrictToUnitCode?: string
): ColumnDef<TicketRow, unknown>[] {
  const base: ColumnDef<TicketRow, unknown>[] = [
    {
      accessorKey: "ticketCode",
      header: "ID Tiket",
      cell: ({ row }) => (
        <span className="num font-semibold text-[#1E3A8A]">
          {row.original.ticketCode}
        </span>
      ),
    },
    {
      accessorKey: "categoryLabel",
      header: "Kategori",
      cell: ({ row }) => (
        <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {row.original.categoryLabel}
        </span>
      ),
    },
    {
      accessorKey: "summary",
      header: "Ringkasan",
      cell: ({ row }) => (
        <div className="max-w-xs space-y-0.5">
          <p className="font-medium text-slate-900">{row.original.summary}</p>
          {row.original.aiCategory && (
            <p className="text-[11px] text-slate-600">
              Saran AI: {COMPLAINT_CATEGORY_LABELS[row.original.aiCategory]} (
              {Math.round((row.original.aiConfidence ?? 0.7) * 100)}%)
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "unitName",
      header: "Unit",
    },
    {
      accessorKey: "ageDays",
      header: "Usia",
      cell: ({ row }) => <span className="num">{row.original.ageDays} hr</span>,
    },
    {
      accessorKey: "urgency",
      header: "Urgensi",
      cell: ({ row }) => <UrgencyBadge urgency={row.original.urgency} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <TicketStatusBadge status={row.original.status} />,
    },
  ];

  if (canManage) {
    base.push({
      id: "actions",
      header: "Aksi",
      enableSorting: false,
      cell: ({ row }) =>
        !restrictToUnitCode || row.original.unitCode === restrictToUnitCode ? (
          <ComplaintManageDialog ticket={row.original} />
        ) : (
          <span className="text-[11px] text-slate-500">Unit lain</span>
        ),
    });
  }

  return base;
}

const ASSISTANCE_STATUSES: AssistanceStatusKey[] = [
  "DIAJUKAN",
  "DIVERIFIKASI",
  "PERLU_KLARIFIKASI",
  "DIPROSES",
  "MENUNGGU_SUMBER_DAYA",
  "SELESAI",
];

export function ComplaintsAndSatisfactionView({
  units,
  statusCounts,
  tickets,
  satisfaction,
  canManage = true,
  canManageAssistance = false,
  canExport = true,
  restrictToUnitCode,
  initialAssistance = [],
}: {
  units: UnitOption[];
  statusCounts: { PROSES: number; DITANGANI: number; SELESAI: number };
  tickets: TicketRow[];
  satisfaction: {
    respondentCount: number;
    overall: number;
    aspects: { key: string; label: string; score: number }[];
    trend: { month: string; indeks: number; responden: number }[];
    comments: {
      id: string;
      unitName: string;
      disabilityLabel: string;
      overall: number;
      comment: string;
      submittedAt: string;
    }[];
  };
  canManage?: boolean;
  canManageAssistance?: boolean;
  canExport?: boolean;
  restrictToUnitCode?: string;
  initialAssistance?: AssistanceRequestItem[];
}) {
  const router = useRouter();
  const ticketColumns = buildTicketColumns(canManage, restrictToUnitCode);
  const [assistanceRows, setAssistanceRows] =
    useState<AssistanceRequestItem[]>(initialAssistance);
  useEffect(() => {
    setAssistanceRows(initialAssistance);
  }, [initialAssistance]);
  const writableUnits = restrictToUnitCode
    ? units.filter((u) => u.code === restrictToUnitCode)
    : units;
  const [assistStatus, setAssistStatus] = useState<Record<string, AssistanceStatusKey>>({});
  const [assistAssigned, setAssistAssigned] = useState<Record<string, string>>({});
  const [assistNote, setAssistNote] = useState<Record<string, string>>({});
  const [assistBusyId, setAssistBusyId] = useState<string | null>(null);
  const [assistMsg, setAssistMsg] = useState<string | null>(null);

  async function handleUpdateAssistance(row: AssistanceRequestItem) {
    setAssistMsg(null);
    setAssistBusyId(row.id);
    const nextStatus = assistStatus[row.id] ?? row.status;
    const nextAssigned = (assistAssigned[row.id] ?? row.assignedUnit).trim();
    const nextNote =
      (assistNote[row.id] ?? "").trim() ||
      `Status pengajuan ${row.requestCode} diperbarui menjadi ${ASSISTANCE_STATUS_LABELS[nextStatus]}.`;

    try {
      const res = await fetch(`/api/assistance/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          staffNote: nextNote,
          assignedUnit: nextAssigned || undefined,
        }),
      });
      const json = await res.json();
      if (res.ok && json.request) {
        setAssistanceRows((prev) =>
          prev.map((item) => (item.id === row.id ? json.request : item))
        );
        setAssistMsg(`Pengajuan ${row.requestCode} berhasil diperbarui.`);
        router.refresh();
      }
    } finally {
      setAssistBusyId(null);
    }
  }

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Pengaduan &amp; Kepuasan Layanan
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            <strong className="num text-slate-950">{statusCounts.PROSES}</strong>{" "}
            proses ·{" "}
            <strong className="num text-[#1E3A8A]">
              {statusCounts.DITANGANI}
            </strong>{" "}
            ditangani ·{" "}
            <strong className="num text-[#047857]">
              {statusCounts.SELESAI}
            </strong>{" "}
            selesai · Indeks kepuasan{" "}
            <strong className="num text-slate-950">
              {satisfaction.overall}/100
            </strong>
          </p>
        </div>
        {canManage ? (
          <ComplaintCreateDialog units={writableUnits} />
        ) : (
          <span className="rounded-sm bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            Mode Pemantauan (Baca Saja)
          </span>
        )}
      </div>

      <Tabs defaultValue="tickets">
        <TabsList aria-label="Pilih sub-modul pengaduan atau kepuasan">
          <TabsTrigger value="tickets">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tiket Pengaduan ({tickets.length})</span>
          </TabsTrigger>
          {canManageAssistance && (
            <TabsTrigger value="assistance">
              <HandHelping className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pengajuan Bantuan ({assistanceRows.length})</span>
            </TabsTrigger>
          )}
          <TabsTrigger value="satisfaction">
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Indeks Kepuasan ({satisfaction.overall}/100)</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tickets">
          <Panel>
            <PanelHeader
              title="Daftar Tiket Pengaduan"
              description={
                canManage
                  ? "Klik 'Kelola' untuk memperbarui status penanganan atau membaca riwayat tindak lanjut."
                  : "Daftar tiket pengaduan beserta riwayat tindak lanjut unit terkait."
              }
              icon={<MessageSquare className="h-4 w-4" />}
              actions={
                canExport ? <ExportButtons dataset="complaints" compact /> : undefined
              }
            />
            <DataTable
              columns={ticketColumns}
              data={tickets}
              caption="Daftar tiket pengaduan layanan inklusif"
              pageSize={10}
            />
          </Panel>
        </TabsContent>

        {canManageAssistance && (
          <TabsContent value="assistance">
            <Panel>
              <PanelHeader
                title="Pengajuan Bantuan & Pendampingan Mahasiswa"
                description="Verifikasi profil & kebutuhan, tetapkan status tindak lanjut, atau catat prioritas menunggu sumber daya."
                icon={<HandHelping className="h-4 w-4" />}
              />

              {assistMsg && (
                <div
                  role="status"
                  className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                >
                  {assistMsg}
                </div>
              )}

              {assistanceRows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                  Belum ada pengajuan bantuan pada unit ini.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                  {assistanceRows.map((row) => {
                    const selectedStatus = assistStatus[row.id] ?? row.status;
                    return (
                      <li key={row.id} className="space-y-3 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="num font-semibold text-[#1E3A8A]">
                              {row.requestCode}
                            </span>
                            <span className="font-heading text-sm font-semibold text-slate-950">
                              {row.assistanceType}
                            </span>
                          </div>
                          <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                            {ASSISTANCE_STATUS_LABELS[row.status]}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700">{row.description}</p>
                        <p className="text-xs text-slate-600">
                          Pemohon: <strong className="text-slate-900">{row.requesterName}</strong> ·
                          Unit: {row.unitName} · Jadwal: {row.scheduleNote}
                        </p>

                        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                          <select
                            aria-label={`Ubah status pengajuan ${row.requestCode}`}
                            value={selectedStatus}
                            onChange={(e) =>
                              setAssistStatus((prev) => ({
                                ...prev,
                                [row.id]: e.target.value as AssistanceStatusKey,
                              }))
                            }
                            className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                          >
                            {ASSISTANCE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {ASSISTANCE_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                          <Input
                            aria-label={`Tugaskan petugas atau unit untuk ${row.requestCode}`}
                            value={assistAssigned[row.id] ?? row.assignedUnit}
                            onChange={(e) =>
                              setAssistAssigned((prev) => ({
                                ...prev,
                                [row.id]: e.target.value,
                              }))
                            }
                            placeholder="Petugas / Unit penanggung jawab"
                            className="h-8 w-full text-xs sm:w-48"
                          />
                          <Input
                            aria-label={`Catatan petugas untuk ${row.requestCode}`}
                            value={assistNote[row.id] ?? row.staffNote}
                            onChange={(e) =>
                              setAssistNote((prev) => ({
                                ...prev,
                                [row.id]: e.target.value,
                              }))
                            }
                            className="h-8 flex-1 text-xs"
                          />
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={assistBusyId === row.id}
                            onClick={() => handleUpdateAssistance(row)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {assistBusyId === row.id ? "Menyimpan..." : "Simpan Status"}
                            </span>
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </TabsContent>
        )}

        <TabsContent value="satisfaction" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-5">
              <PanelHeader
                title="Skor per Aspek Layanan"
                description={`${satisfaction.respondentCount} responden pada filter aktif.`}
                icon={<ThumbsUp className="h-4 w-4" />}
                actions={<ExportButtons dataset="satisfaction" compact />}
              />
              <div className="mb-4 flex items-baseline gap-1.5 border-b border-slate-100 pb-4">
                <span className="num font-heading text-3xl font-semibold text-[#1E3A8A]">
                  {satisfaction.overall}
                </span>
                <span className="num text-sm font-medium text-slate-600">
                  /100
                </span>
              </div>
              <HorizontalBarList
                items={satisfaction.aspects.map((a) => ({
                  label: a.label,
                  value: a.score,
                  valueLabel: `${a.score}/100`,
                  tone:
                    a.score >= 84
                      ? "success"
                      : a.score >= 76
                      ? "brand"
                      : "warning",
                }))}
                showThresholdLine
                threshold={80}
              />
            </Panel>

            <Panel className="lg:col-span-7">
              <PanelHeader
                title="Tren Indeks Kepuasan Bulanan"
                description="Perkembangan persepsi mahasiswa penyandang disabilitas."
                icon={<ThumbsUp className="h-4 w-4" />}
              />
              <ChartFigure
                compact
                title="Tren Indeks Kepuasan Bulanan"
                summary={`Tren indeks kepuasan bulanan pada ${satisfaction.trend.length} bulan terdata.`}
                columns={[
                  { key: "month", label: "Bulan" },
                  { key: "indeks", label: "Indeks (/100)", align: "right" },
                  { key: "responden", label: "Responden", align: "right" },
                ]}
                rows={satisfaction.trend}
              >
                <SingleAreaTrendChart
                  data={satisfaction.trend.map((t) => ({
                    month: t.month,
                    value: t.indeks,
                  }))}
                  seriesName="Indeks Kepuasan"
                  unit="/100"
                  height={230}
                />
              </ChartFigure>
            </Panel>
          </div>

          <Panel>
            <PanelHeader
              title="Umpan Balik Terbaru"
              description="Komentar kualitatif dari mahasiswa responden survei."
              icon={<MessageSquare className="h-4 w-4" />}
            />
            {satisfaction.comments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                Belum ada komentar pada rentang filter ini.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {satisfaction.comments.map((c) => (
                  <li key={c.id} className="p-4">
                    <blockquote className="max-w-prose text-[13px] leading-relaxed text-slate-900">
                      &ldquo;{c.comment}&rdquo;
                    </blockquote>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {c.unitName} · {c.disabilityLabel} · Skor{" "}
                      <span className="num font-semibold text-slate-800">
                        {c.overall}/100
                      </span>{" "}
                      · {formatDate(c.submittedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
