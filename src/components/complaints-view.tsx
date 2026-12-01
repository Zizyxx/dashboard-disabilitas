"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { MessageSquare, MessageSquareWarning, ThumbsUp } from "lucide-react";
import { formatDate } from "@/lib/format";
import { COMPLAINT_CATEGORY_LABELS } from "@/lib/labels";
import { ChartFigure } from "./chart-figure";
import { HorizontalBarList, TrendLineChart } from "./charts";
import {
  ComplaintCreateDialog,
  ComplaintManageDialog,
  type TicketRow,
  type UnitOption,
} from "./complaint-dialogs";
import { DataTable } from "./data-table";
import { ExportButtons } from "./export-buttons";
import { Panel, PanelHeader } from "./ui/panel";
import { TicketStatusBadge, UrgencyBadge } from "./status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

const ticketColumns: ColumnDef<TicketRow, unknown>[] = [
  {
    accessorKey: "ticketCode",
    header: "ID Tiket",
    cell: ({ row }) => (
      <span className="num font-bold text-[#1E3A8A]">
        {row.original.ticketCode}
      </span>
    ),
  },
  {
    accessorKey: "categoryLabel",
    header: "Kategori",
    cell: ({ row }) => (
      <span className="text-xs font-semibold text-slate-700">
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
          <p className="text-[0.6875rem] text-slate-500">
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
  {
    id: "actions",
    header: "Aksi",
    enableSorting: false,
    cell: ({ row }) => <ComplaintManageDialog ticket={row.original} />,
  },
];

export function ComplaintsAndSatisfactionView({
  units,
  statusCounts,
  tickets,
  satisfaction,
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
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="inline-flex items-center gap-2.5 font-heading text-2xl font-bold text-slate-950">
            <MessageSquareWarning className="h-5 w-5 text-[#1E3A8A]" aria-hidden="true" />
            <span>Pengaduan &amp; Kepuasan Layanan</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <strong className="num text-slate-950">{statusCounts.PROSES}</strong>{" "}
            proses ·{" "}
            <strong className="num text-[#1E3A8A]">
              {statusCounts.DITANGANI}
            </strong>{" "}
            ditangani ·{" "}
            <strong className="num text-[#15803D]">
              {statusCounts.SELESAI}
            </strong>{" "}
            selesai · Indeks kepuasan{" "}
            <strong className="num text-slate-950">
              {satisfaction.overall}/100
            </strong>
          </p>
        </div>
        <ComplaintCreateDialog units={units} />
      </div>

      <Tabs defaultValue="tickets">
        <TabsList aria-label="Pilih sub-modul pengaduan atau kepuasan">
          <TabsTrigger value="tickets">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tiket Pengaduan ({tickets.length})</span>
          </TabsTrigger>
          <TabsTrigger value="satisfaction">
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Indeks Kepuasan ({satisfaction.overall}/100)</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tickets">
          <Panel>
            <PanelHeader
              title="Daftar Tiket Pengaduan"
              description="Klik 'Kelola' untuk memperbarui status penanganan atau membaca riwayat tindak lanjut."
              actions={<ExportButtons dataset="complaints" compact />}
            />
            <DataTable
              columns={ticketColumns}
              data={tickets}
              caption="Daftar tiket pengaduan layanan inklusif"
              pageSize={10}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="satisfaction" className="space-y-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <Panel className="lg:col-span-5">
              <PanelHeader
                title="Skor per Aspek Layanan"
                description={`${satisfaction.respondentCount} responden pada filter aktif.`}
                actions={<ExportButtons dataset="satisfaction" compact />}
              />
              <div className="mb-5 flex items-baseline gap-1.5 border-b border-slate-200 pb-4">
                <span className="num font-heading text-4xl font-bold text-[#1E3A8A]">
                  {satisfaction.overall}
                </span>
                <span className="num text-base font-medium text-slate-500">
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
              />
              <ChartFigure
                title="Tren Indeks Kepuasan Bulanan"
                summary={`Tren indeks kepuasan bulanan pada ${satisfaction.trend.length} bulan terdata.`}
                columns={[
                  { key: "month", label: "Bulan" },
                  { key: "indeks", label: "Indeks (/100)", align: "right" },
                  { key: "responden", label: "Responden", align: "right" },
                ]}
                rows={satisfaction.trend}
              >
                <TrendLineChart
                  data={satisfaction.trend.map((t) => ({
                    month: t.month,
                    kepuasan: t.indeks,
                    tepatWaktu: t.indeks,
                    penyelesaian: t.indeks,
                  }))}
                  height={230}
                />
              </ChartFigure>
            </Panel>
          </div>

          <Panel>
            <PanelHeader
              title="Umpan Balik Terbaru"
              description="Komentar kualitatif dari mahasiswa responden survei."
            />
            {satisfaction.comments.length === 0 ? (
              <p className="text-sm text-slate-600">
                Belum ada komentar pada rentang filter ini.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {satisfaction.comments.map((c) => (
                  <li key={c.id} className="py-3.5">
                    <blockquote className="text-sm text-slate-900">
                      “{c.comment}”
                    </blockquote>
                    <p className="mt-1 text-xs text-slate-500">
                      {c.unitName} · {c.disabilityLabel} · Skor{" "}
                      <span className="num font-semibold text-slate-700">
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
