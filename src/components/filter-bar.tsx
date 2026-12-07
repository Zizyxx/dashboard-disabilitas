"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Accessibility, Building2, Calendar, RotateCcw, Search } from "lucide-react";
import { buildFilterQueryString } from "@/lib/filters";
import { DISABILITY_LABELS, DISABILITY_ORDER, PERIOD_LABELS } from "@/lib/labels";
import { Button } from "./ui/button";

export interface FilterUnitOption {
  code: string;
  shortName: string;
  name: string;
}

export function FilterBar({
  units,
  onDone,
}: {
  units: FilterUnitOption[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentPeriod = searchParams.get("period") ?? "6m";
  const currentUnit = searchParams.get("unit") ?? "ALL";
  const currentDisability = searchParams.get("disability") ?? "ALL";
  const currentQ = searchParams.get("q") ?? "";

  const [searchInput, setSearchInput] = useState(currentQ);

  useEffect(() => {
    setSearchInput(currentQ);
  }, [currentQ]);

  function applyChange(patch: {
    period?: string;
    unit?: string;
    disability?: string;
    q?: string;
  }) {
    const next = {
      period: patch.period ?? currentPeriod,
      unit: patch.unit ?? currentUnit,
      disability: patch.disability ?? currentDisability,
      q: patch.q ?? searchInput,
    };
    const qs = buildFilterQueryString(next);
    router.replace(`${pathname}${qs}`, { scroll: false });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyChange({ q: searchInput });
    onDone?.();
  }

  function resetFilters() {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
    onDone?.();
  }

  const isFiltered =
    currentPeriod !== "6m" ||
    currentUnit !== "ALL" ||
    currentDisability !== "ALL" ||
    currentQ.trim() !== "";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <p className="font-heading text-sm font-bold text-slate-900">
          Filter Data Dashboard
        </p>
        {isFiltered && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-period"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Periode</span>
          </label>
          <select
            id="filter-period"
            value={currentPeriod}
            onChange={(e) => applyChange({ period: e.target.value })}
            className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 focus:border-[#1E3A8A] motion-reduce:transition-none"
          >
            {Object.entries(PERIOD_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-unit"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Fakultas / Unit</span>
          </label>
          <select
            id="filter-unit"
            value={currentUnit}
            onChange={(e) => applyChange({ unit: e.target.value })}
            className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 focus:border-[#1E3A8A] motion-reduce:transition-none"
          >
            <option value="ALL">Semua Fakultas / Unit</option>
            {units.map((u) => (
              <option key={u.code} value={u.code}>
                {u.shortName} — {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-disability"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
          >
            <Accessibility className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Jenis Disabilitas</span>
          </label>
          <select
            id="filter-disability"
            value={currentDisability}
            onChange={(e) => applyChange({ disability: e.target.value })}
            className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 transition-colors duration-150 focus:border-[#1E3A8A] motion-reduce:transition-none"
          >
            <option value="ALL">Semua Jenis</option>
            {DISABILITY_ORDER.map((d) => (
              <option key={d} value={d}>
                {DISABILITY_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="space-y-2 border-t border-slate-100 pt-2.5"
      >
        <label htmlFor="filter-search" className="block text-xs font-medium text-slate-700">
          Kata Kunci
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="filter-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari tiket, gedung, prodi..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition-colors duration-150 focus:border-[#1E3A8A] motion-reduce:transition-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md">
            Cari
          </Button>
        </div>
      </form>
    </div>
  );
}
