"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Accessibility,
  ChevronRight,
  Database,
  FileBarChart,
  GraduationCap,
  HandHelping,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  MonitorCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ServerCog,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  hasPermission,
  ROLE_HOME_PATH,
  ROLE_SHORT_LABELS,
  type Permission,
} from "@/lib/auth/rbac";
import type { SessionUser } from "@/lib/auth/session";
import type { NotificationItem } from "@/lib/data/portal-store";
import { buildFilterQueryString } from "@/lib/filters";
import { DISABILITY_LABELS, PERIOD_LABELS, type DisabilityKey } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AccessibilityToolbar } from "./accessibility-toolbar";
import { CommandPalette } from "./command-palette";
import { FilterBar, type FilterUnitOption } from "./filter-bar";
import { NotificationBell } from "./notification-bell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

interface NavItemDef {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
}

const NAV_GROUPS: { group: string; items: NavItemDef[] }[] = [
  {
    group: "Layanan Pengguna",
    items: [
      { href: "/portal", label: "Portal Layanan", icon: HandHelping, permission: "portal:access" },
      { href: "/dosen", label: "Dukungan Dosen", icon: GraduationCap, permission: "dosen:support_log" },
    ],
  },
  {
    group: "Ikhtisar",
    items: [
      { href: "/", label: "Ringkasan", icon: LayoutDashboard, permission: "dashboard:view" },
    ],
  },
  {
    group: "Monitoring Layanan",
    items: [
      { href: "/students", label: "Data Mahasiswa", icon: Users, permission: "students:view" },
      { href: "/audit/physical", label: "Audit Fisik", icon: Accessibility, permission: "audit:physical:view" },
      { href: "/audit/digital", label: "Audit Digital", icon: MonitorCheck, permission: "audit:digital:view" },
      { href: "/complaints", label: "Pengaduan & Kepuasan", icon: MessageSquareWarning, permission: "complaints:view" },
    ],
  },
  {
    group: "Analitik & Tata Kelola",
    items: [
      { href: "/ai-insight", label: "AI Insight", icon: Sparkles, permission: "ai:view" },
      { href: "/reports", label: "Laporan & Ekspor", icon: FileBarChart, permission: "reports:export" },
      { href: "/admin/integration", label: "Integrasi & Akses", icon: ServerCog, permission: "integration:manage" },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Ringkasan",
  "/portal": "Portal Layanan",
  "/dosen": "Dukungan Dosen",
  "/students": "Data Mahasiswa",
  "/audit/physical": "Audit Fisik",
  "/audit/digital": "Audit Digital",
  "/complaints": "Pengaduan & Kepuasan",
  "/ai-insight": "AI Insight",
  "/reports": "Laporan & Ekspor",
  "/admin/integration": "Integrasi & Akses",
};

interface ActiveChip {
  key: "period" | "unit" | "disability" | "q";
  label: string;
}

function DashboardShellInner({
  user,
  units,
  initialNotifications,
  dataSource,
  children,
}: {
  user: SessionUser;
  units: FilterUnitOption[];
  initialNotifications: NotificationItem[];
  dataSource: "postgresql" | "demo-memory";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [navOpen, setNavOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [railMode, setRailMode] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sidebar-rail");
      if (saved === "1") setRailMode(true);
    } catch {
      // Abaikan
    }
  }, []);

  function toggleRail() {
    setRailMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sidebar-rail", next ? "1" : "0");
      } catch {
        // Abaikan
      }
      return next;
    });
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const visibleNavGroups = useMemo(() => {
    return NAV_GROUPS.map((grp) => ({
      ...grp,
      items: grp.items.filter((item) => hasPermission(user.role, item.permission)),
    })).filter((grp) => grp.items.length > 0);
  }, [user.role]);

  const canFilterDashboard = hasPermission(user.role, "dashboard:view");
  const homePath = ROLE_HOME_PATH[user.role];

  const query = searchParams.toString();
  const currentPeriod = searchParams.get("period") ?? "6m";
  const currentUnit = searchParams.get("unit") ?? "ALL";
  const currentDisability = searchParams.get("disability") ?? "ALL";
  const currentQ = searchParams.get("q") ?? "";

  const activeChips: ActiveChip[] = [];
  if (canFilterDashboard) {
    if (currentPeriod && currentPeriod !== "6m") {
      activeChips.push({
        key: "period",
        label: PERIOD_LABELS[currentPeriod] ?? currentPeriod,
      });
    }
    if (currentUnit && currentUnit !== "ALL") {
      activeChips.push({ key: "unit", label: `Unit: ${currentUnit}` });
    }
    if (
      currentDisability &&
      currentDisability !== "ALL" &&
      DISABILITY_LABELS[currentDisability as DisabilityKey]
    ) {
      activeChips.push({
        key: "disability",
        label: DISABILITY_LABELS[currentDisability as DisabilityKey],
      });
    }
    if (currentQ.trim()) {
      activeChips.push({ key: "q", label: `Cari: "${currentQ.trim()}"` });
    }
  }

  function removeFilter(key: ActiveChip["key"]) {
    const next = {
      period: key === "period" ? "6m" : currentPeriod,
      unit: key === "unit" ? "ALL" : currentUnit,
      disability: key === "disability" ? "ALL" : currentDisability,
      q: key === "q" ? "" : currentQ,
    };
    const nextQs = buildFilterQueryString(next);
    router.replace(`${pathname}${nextQs}`, { scroll: false });
  }

  const activePageTitle = PAGE_TITLES[pathname] ?? "Dashboard";
  const sidebarWidth = railMode ? "4.25rem" : "15.5rem";

  return (
    <div
      className="dashboard-shell flex min-h-dvh flex-col bg-[#F8FAFC] text-[#0F172A] lg:fixed lg:inset-0 lg:grid lg:grid-cols-[var(--sidebar-w)_minmax(0,1fr)] lg:grid-rows-[3.5rem_minmax(0,1fr)] lg:overflow-hidden"
      style={{ "--sidebar-w": sidebarWidth } as React.CSSProperties}
    >
      {/* Sidebar Desktop Tetap yang Tenang */}
      <aside
        aria-label="Navigasi samping"
        className="no-print hidden min-h-0 overflow-hidden border-r border-slate-200 bg-slate-50 lg:row-span-full lg:flex lg:flex-col"
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-slate-200 px-3",
            railMode ? "justify-center" : "justify-between"
          )}
        >
          <Link
            href={query && canFilterDashboard ? `${homePath}?${query}` : homePath}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-md py-1 text-slate-950 transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none",
              railMode && "justify-center"
            )}
            title="Dashboard Tata Kelola Layanan Inklusif — UIN Jakarta"
          >
            <Image
              src="/uin-logo.png"
              alt="Logo UIN Syarif Hidayatullah Jakarta"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 object-contain"
              priority
            />
            {!railMode && (
              <div className="min-w-0">
                <p className="truncate font-heading text-[13px] font-semibold leading-tight text-slate-950">
                  Layanan Inklusif
                </p>
                <p className="truncate text-[11px] leading-tight text-slate-600">
                  UIN Jakarta
                </p>
              </div>
            )}
          </Link>

          {!railMode && (
            <button
              type="button"
              onClick={toggleRail}
              aria-label="Ciutkan sidebar navigasi"
              title="Ciutkan sidebar"
              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-900 motion-reduce:transition-none"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav
          aria-label="Navigasi utama"
          className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2.5 py-4"
        >
          {visibleNavGroups.map((grp) => (
            <div key={grp.group} className="space-y-1">
              {!railMode && (
                <p className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {grp.group}
                </p>
              )}
              <ul role="list" className="space-y-0.5">
                {grp.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  const target =
                    query && canFilterDashboard ? `${item.href}?${query}` : item.href;

                  return (
                    <li key={item.href}>
                      <Link
                        href={target}
                        aria-current={isActive ? "page" : undefined}
                        title={railMode ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 motion-reduce:transition-none",
                          railMode && "justify-center px-0",
                          isActive
                            ? "bg-white font-medium text-slate-950 ring-1 ring-slate-200/90"
                            : "font-normal text-slate-600 hover:bg-slate-200/60 hover:text-slate-950"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-[#1E3A8A]" : "text-slate-500"
                          )}
                          aria-hidden="true"
                        />
                        {!railMode && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer Sidebar — Info Sesi Akun + Keluar */}
        <div className="space-y-2 border-t border-slate-200 p-2.5">
          {railMode ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={toggleRail}
                aria-label="Perluas sidebar navigasi"
                title="Perluas sidebar"
                className="flex w-full cursor-pointer items-center justify-center rounded-md p-2 text-slate-600 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-950 motion-reduce:transition-none"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Keluar dari akun"
                title="Keluar"
                className="flex w-full cursor-pointer items-center justify-center rounded-md p-2 text-slate-600 transition-colors duration-150 hover:bg-red-50 hover:text-[#B91C1C] motion-reduce:transition-none"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-sm bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
                    {ROLE_SHORT_LABELS[user.role]}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label="Keluar dari akun"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition-colors duration-150 hover:bg-red-50 hover:text-[#B91C1C] motion-reduce:transition-none"
                  >
                    <LogOut className="h-3 w-3" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
                <p className="mt-1.5 truncate font-medium text-slate-900">{user.name}</p>
                <p className="truncate text-[11px] text-slate-500">{user.unitLabel}</p>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-slate-100/80 px-2.5 py-2 text-[11px] text-slate-600">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    dataSource === "postgresql" ? "bg-[#047857]" : "bg-[#B45309]"
                  )}
                  aria-hidden="true"
                />
                <Database className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">
                  {dataSource === "postgresql" ? "PostgreSQL Aktif" : "Simulasi Memori"}
                </span>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Topbar Solid */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 md:px-6 lg:static">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={navOpen}
            className="-ml-1 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors duration-150 hover:bg-slate-50 lg:hidden motion-reduce:transition-none"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-[13px]">
              <li className="hidden sm:inline">
                <Link
                  href={query && canFilterDashboard ? `${homePath}?${query}` : homePath}
                  className="font-medium text-slate-600 transition-colors duration-150 hover:text-[#1E3A8A] motion-reduce:transition-none"
                >
                  Layanan Inklusif
                </Link>
              </li>
              <li className="hidden text-slate-400 sm:inline" aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li
                aria-current="page"
                className="truncate font-heading font-semibold text-slate-950"
              >
                {activePageTitle}
              </li>
            </ol>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Pemicu Command Palette Ctrl+K */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Pencarian cepat dan navigasi (Ctrl+K)"
            className="hidden h-8 cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-600 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 md:inline-flex motion-reduce:transition-none"
          >
            <Search className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Lompat cepat...</span>
            <kbd className="ml-1 rounded-sm border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
              Ctrl K
            </kbd>
          </button>

          {canFilterDashboard && (
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Buka panel filter data"
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none",
                    activeChips.length > 0
                      ? "border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filter</span>
                  {activeChips.length > 0 && (
                    <span className="num rounded-sm bg-[#1E3A8A] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                      {activeChips.length}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 sm:w-96">
                <FilterBar units={units} onDone={() => setFilterOpen(false)} />
              </PopoverContent>
            </Popover>
          )}

          <NotificationBell initialItems={initialNotifications} />

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Buka pengaturan aksesibilitas"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 motion-reduce:transition-none"
              >
                <Accessibility className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                <span className="hidden sm:inline">Aksesibilitas</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <AccessibilityToolbar />
            </PopoverContent>
          </Popover>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Keluar dari akun"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-red-200 hover:bg-red-50 hover:text-[#B91C1C] lg:hidden motion-reduce:transition-none"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Konten Utama yang Scroll Mandiri */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:overflow-y-auto">
        {activeChips.length > 0 && (
          <div className="no-print shrink-0 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
            <div
              role="toolbar"
              aria-label="Filter aktif"
              className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-slate-600">Filter aktif:</span>
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={() => removeFilter(chip.key)}
                      aria-label={`Hapus filter ${chip.label}`}
                      className="ml-0.5 cursor-pointer rounded-sm p-0.5 text-[#1E3A8A] transition-colors duration-150 hover:bg-blue-100 motion-reduce:transition-none"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => router.replace(pathname, { scroll: false })}
                className="cursor-pointer font-medium text-slate-600 transition-colors duration-150 hover:text-slate-950 hover:underline motion-reduce:transition-none"
              >
                Hapus semua
              </button>
            </div>
          </div>
        )}

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1400px] grow px-4 py-6 focus:outline-none md:px-6 lg:px-8"
        >
          {children}
        </main>

        <footer className="no-print shrink-0 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-1 px-4 py-3.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between md:px-6 lg:px-8">
            <span>
              UIN Syarif Hidayatullah Jakarta · Peran:{" "}
              <strong className="font-medium text-slate-800">
                {ROLE_SHORT_LABELS[user.role]}
              </strong>{" "}
              · Sumber:{" "}
              <strong className="font-medium text-slate-800">
                {dataSource === "postgresql"
                  ? "PostgreSQL"
                  : "Simulasi Memori"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Keyboard className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>WCAG 2.1 AA · Tab / Enter / Esc / Ctrl+K</span>
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Navigation Drawer */}
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <DialogContent className="left-0 top-0 h-full max-h-screen w-72 translate-x-0 translate-y-0 rounded-none border-r border-slate-200 bg-slate-50 p-5">
          <DialogHeader>
            <DialogTitle>Layanan Inklusif</DialogTitle>
            <DialogDescription>
              {user.name} · {ROLE_SHORT_LABELS[user.role]}
            </DialogDescription>
          </DialogHeader>

          <nav aria-label="Navigasi seluler" className="mt-2 space-y-5">
            {visibleNavGroups.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {grp.group}
                </p>
                <ul role="list" className="space-y-0.5">
                  {grp.items.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const target =
                      query && canFilterDashboard ? `${item.href}?${query}` : item.href;

                    return (
                      <li key={item.href}>
                        <Link
                          href={target}
                          onClick={() => setNavOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 motion-reduce:transition-none",
                            isActive
                              ? "bg-white font-medium text-slate-950 ring-1 ring-slate-200"
                              : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-950"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-[#1E3A8A]" : "text-slate-500"
                            )}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => {
                setNavOpen(false);
                void handleLogout();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-red-50 hover:text-[#B91C1C]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        role={user.role}
        units={units}
        currentQuery={query}
        currentPathname={pathname}
      />
    </div>
  );
}

export function DashboardShell({
  user,
  units,
  initialNotifications = [],
  dataSource = "demo-memory",
  children,
}: {
  user: SessionUser;
  units: FilterUnitOption[];
  initialNotifications?: NotificationItem[];
  dataSource?: "postgresql" | "demo-memory";
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#F8FAFC]" />}>
      <DashboardShellInner
        user={user}
        units={units}
        initialNotifications={initialNotifications}
        dataSource={dataSource}
      >
        {children}
      </DashboardShellInner>
    </Suspense>
  );
}
