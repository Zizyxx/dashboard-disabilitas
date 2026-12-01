"use client";

import { useState } from "react";
import { BarChart3, Table as TableIcon } from "lucide-react";
import { Button } from "./ui/button";

export interface ChartTableColumn {
  key: string;
  label: string;
  align?: "left" | "right";
}

export function ChartFigure({
  title,
  summary,
  columns,
  rows,
  children,
}: {
  title: string;
  summary: string;
  columns: ChartTableColumn[];
  rows: Record<string, string | number>[];
  children: React.ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-sm text-slate-600">{summary}</figcaption>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowTable((v) => !v)}
          aria-pressed={showTable}
          aria-label={
            showTable
              ? `Tampilkan grafik ${title}`
              : `Tampilkan tabel data alternatif untuk ${title}`
          }
        >
          {showTable ? (
            <>
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan grafik</span>
            </>
          ) : (
            <>
              <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan tabel data</span>
            </>
          )}
        </Button>
      </div>

      {showTable ? (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{title} — tabel data alternatif</caption>
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-700">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`border-b border-slate-200 px-3 py-2 ${
                      col.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2 text-slate-800 ${
                        col.align === "right" ? "num text-right font-medium" : "text-left"
                      }`}
                    >
                      {row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div role="img" aria-label={`${title}: ${summary}`}>
          {children}
        </div>
      )}
    </figure>
  );
}
