"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Accessibility,
  FileBarChart,
  Keyboard,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  MonitorCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { DISABILITY_LABELS, PERIOD_LABELS, type DisabilityKey } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AccessibilityToolbar } from "./accessibility-toolbar";
import { FilterBar, type FilterUnitOption } from "./filter-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const NAV_GROUPS = [
  {
    group: "Ikhtisar",
    items: [{ href: "/", label: "Ringkasan", icon: LayoutDashboard }],
  },
  {
    group: "Monitoring Layanan",
    items: [
      { href: "/students", label: "Data Mahasiswa", icon: Users },
      { href: "/audit/physical", label: "Audit Fisik", icon: Accessibility },
      { href: "/audit/digital", label: "Audit Digital", icon: MonitorCheck },
      { href: "/complaints", label: "Pengaduan & Kepuasan", icon: MessageSquareWarning },
    ],
  },
  {
    group: "Analitik & Keluaran",
    items: [
      { href: "/ai-insight", label: "AI Insight", icon: Sparkles },
      { href: "/reports", label: "Laporan & Ekspor", icon: FileBarChart },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Ringkasan",
  "/students": "Data Mahasiswa",
  "/audit/physical": "Audit Fisik",
  "/audit/digital": "Audit Digital",
  "/complaints": "Pengaduan & Kepuasan",
  "/ai-insight": "AI Insight",
  "/reports": "Laporan & Ekspor",
};

function DashboardShellInner({
  units,
  dataSource,
  children,
}: {
  units: FilterUnitOption[];
  dataSource: "postgresql" | "demo-memory";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [navOpen, setNavOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const query = searchParams.toString();
  const currentPeriod = searchParams.get("period") ?? "6m";
  const currentUnit = searchParams.get("unit");
  const currentDisability = searchParams.get("disability") as DisabilityKey | null;
  const currentQ = searchParams.get("q");

  const activeFilterChips: string[] = [];
  if (currentPeriod && currentPeriod !== "6m") {
    activeFilterChips.push(PERIOD_LABELS[currentPeriod] ?? currentPeriod);
  }
  if (currentUnit && currentUnit !== "ALL") {
    activeFilterChips.push(`Unit: ${currentUnit}`);
  }
  if (currentDisability && DISABILITY_LABELS[currentDisability]) {
    activeFilterChips.push(DISABILITY_LABELS[currentDisability]);
  }
  if (currentQ && currentQ.trim()) {
    activeFilterChips.push(`"${currentQ.trim()}"`);
  }

  const activePageTitle = PAGE_TITLES[pathname] ?? "Dashboard";

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0F172A]">
      {/* Top Bar Tunggal yang Tenang */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Buka menu navigasi utama"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <span className="h-4 w-px bg-slate-200" aria-hidden="true" />

            <Link
              href={query ? `/?${query}` : "/"}
              className="inline-flex items-center gap-2 truncate font-heading text-sm font-bold text-slate-950 hover:text-[#1E3A8A]"
            >
              <Accessibility className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
              <span>Layanan Inklusif</span>
            </Link>

            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden truncate text-sm text-slate-600 sm:inline">
              {activePageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Buka panel filter data"
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                    activeFilterChips.length > 0
                      ? "border-[#1E3A8A] bg-[#1E3A8A]/5 text-[#1E3A8A]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filter</span>
                  {activeFilterChips.length > 0 && (
                    <span className="num rounded-full bg-[#1E3A8A] px-1.5 py-0.2 text-[0.625rem] font-bold text-white">
                      {activeFilterChips.length}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 sm:w-96">
                <FilterBar units={units} onDone={() => setFilterOpen(false)} />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Buka pengaturan aksesibilitas"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Aksesibilitas</span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80">
                <AccessibilityToolbar />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Baris ringkas filter aktif (hanya tampil jika ada filter non-default) */}
        {activeFilterChips.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/70">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-1.5 text-xs sm:px-8">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                <span className="font-medium text-slate-500">Filter aktif:</span>
                {activeFilterChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-800"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => router.replace(pathname, { scroll: false })}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Hapus filter</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Konten Utama Terpusat */}
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 focus:outline-none sm:px-8"
      >
        {children}
      </main>

      {/* Footer Minimalis 1 Baris */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>
            UIN Syarif Hidayatullah Jakarta · Sumber data:{" "}
            {dataSource === "postgresql" ? "PostgreSQL" : "Simulasi Memori"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Keyboard className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>WCAG 2.1 AA · Navigasi keyboard: Tab / Enter / Esc</span>
          </span>
        </div>
      </footer>

      {/* Drawer Navigasi (Progressive Disclosure Menu) */}
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <DialogContent className="left-0 top-0 h-full max-h-screen w-72 translate-x-0 translate-y-0 rounded-none border-r border-slate-200 p-5">
          <DialogHeader>
            <DialogTitle>Layanan Inklusif</DialogTitle>
            <DialogDescription>
              UIN Syarif Hidayatullah Jakarta
            </DialogDescription>
          </DialogHeader>

          <nav aria-label="Navigasi utama" className="mt-2 space-y-6">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-1.5">
                <p className="px-2.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-500">
                  {grp.group}
                </p>
                <ul className="space-y-0.5">
                  {grp.items.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const target = query ? `${item.href}?${query}` : item.href;

                    return (
                      <li key={item.href}>
                        <Link
                          href={target}
                          onClick={() => setNavOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors",
                            isActive
                              ? "bg-[#1E3A8A]/8 font-semibold text-[#1E3A8A]"
                              : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
            Data awal menggunakan data simulasi terstruktur dan NIM pseudonim
            untuk keperluan penelitian.
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function DashboardShell({
  units,
  dataSource = "demo-memory",
  children,
}: {
  units: FilterUnitOption[];
  dataSource?: "postgresql" | "demo-memory";
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-8 text-sm text-slate-500">
          Memuat...
        </div>
      }
    >
      <DashboardShellInner units={units} dataSource={dataSource}>
        {children}
      </DashboardShellInner>
    </Suspense>
  );
}
