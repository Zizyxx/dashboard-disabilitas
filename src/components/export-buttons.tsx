"use client";

import { useSearchParams } from "next/navigation";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { Button } from "./ui/button";

export function ExportButtons({
  dataset,
  printType,
  compact = false,
}: {
  dataset: "students" | "complaints" | "physical" | "digital" | "satisfaction" | "risk" | "monthly";
  printType?: "monthly" | "physical" | "digital";
  compact?: boolean;
}) {
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const suffix = qs ? `&${qs}` : "";

  const csvHref = `/api/export/${dataset}?format=csv${suffix}`;
  const xlsxHref = `/api/export/${dataset}?format=xlsx${suffix}`;
  const printHref = printType
    ? `/reports/print?type=${printType}${suffix}`
    : undefined;

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <a
        href={csvHref}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50 motion-reduce:transition-none"
      >
        <Download className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
        <span>{compact ? "CSV" : "Unduh CSV"}</span>
      </a>
      <a
        href={xlsxHref}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50 motion-reduce:transition-none"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        <span>{compact ? "Excel" : "Unduh Excel"}</span>
      </a>
      {printHref && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => window.open(printHref, "_blank", "noopener,noreferrer")}
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{compact ? "PDF" : "Cetak / PDF"}</span>
        </Button>
      )}
    </div>
  );
}
