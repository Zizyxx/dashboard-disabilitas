"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, MinusCircle } from "lucide-react";
import { DataTable } from "./data-table";

export interface StudentTableRow {
  id: string;
  nim: string;
  initials: string;
  gender: string;
  unitName: string;
  programStudi: string;
  cohortYear: number;
  disabilityLabel: string;
  needsAssistance: boolean;
  assistanceTypes: string[];
}

const columns: ColumnDef<StudentTableRow, unknown>[] = [
  {
    accessorKey: "nim",
    header: "NIM (Pseudonim)",
    cell: ({ row }) => (
      <span className="num font-semibold text-slate-900">{row.original.nim}</span>
    ),
  },
  {
    accessorKey: "initials",
    header: "Inisial",
    cell: ({ row }) => (
      <span className="font-medium text-slate-900">
        {row.original.initials}{" "}
        <span className="text-xs text-slate-500">({row.original.gender})</span>
      </span>
    ),
  },
  {
    accessorKey: "unitName",
    header: "Fakultas",
  },
  {
    accessorKey: "programStudi",
    header: "Program Studi",
  },
  {
    accessorKey: "cohortYear",
    header: "Angkatan",
    cell: ({ row }) => <span className="num">{row.original.cohortYear}</span>,
  },
  {
    accessorKey: "disabilityLabel",
    header: "Jenis Disabilitas",
    cell: ({ row }) => (
      <span className="inline-flex rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-800">
        {row.original.disabilityLabel}
      </span>
    ),
  },
  {
    accessorKey: "needsAssistance",
    header: "Pendampingan",
    cell: ({ row }) =>
      row.original.needsAssistance ? (
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 rounded-md border border-blue-300 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#1E3A8A]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Butuh Pendamping</span>
          </span>
          <p className="text-xs text-slate-600">
            {row.original.assistanceTypes.join(", ")}
          </p>
        </div>
      ) : (
        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
          <MinusCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>Mandiri</span>
        </span>
      ),
  },
];

export function StudentsDetailTable({ rows }: { rows: StudentTableRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      caption="Daftar rinci mahasiswa penyandang disabilitas (pseudonim)"
      pageSize={12}
    />
  );
}
