"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Accessibility,
  Building2,
  FileBarChart,
  GraduationCap,
  HandHelping,
  LayoutDashboard,
  MessageSquareWarning,
  MonitorCheck,
  RotateCcw,
  Search,
  ServerCog,
  Sparkles,
  Users,
} from "lucide-react";
import {
  hasPermission,
  type Permission,
  type UserRole,
} from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import type { FilterUnitOption } from "./filter-bar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

interface CommandItem {
  id: string;
  group: "Navigasi Modul" | "Filter Cepat Unit" | "Tindakan";
  label: string;
  hint?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODULE_ITEMS: (Omit<CommandItem, "href"> & { permission: Permission })[] = [
  { id: "nav-portal", group: "Navigasi Modul", label: "Portal Layanan Disabilitas", hint: "/portal", icon: HandHelping, permission: "portal:access" },
  { id: "nav-dosen", group: "Navigasi Modul", label: "Dukungan Pembelajaran Dosen", hint: "/dosen", icon: GraduationCap, permission: "dosen:support_log" },
  { id: "nav-home", group: "Navigasi Modul", label: "Ringkasan Layanan Inklusif", hint: "/", icon: LayoutDashboard, permission: "dashboard:view" },
  { id: "nav-students", group: "Navigasi Modul", label: "Data Mahasiswa Disabilitas", hint: "/students", icon: Users, permission: "students:view" },
  { id: "nav-physical", group: "Navigasi Modul", label: "Audit Aksesibilitas Fisik", hint: "/audit/physical", icon: Accessibility, permission: "audit:physical:view" },
  { id: "nav-digital", group: "Navigasi Modul", label: "Audit Aksesibilitas Digital", hint: "/audit/digital", icon: MonitorCheck, permission: "audit:digital:view" },
  { id: "nav-complaints", group: "Navigasi Modul", label: "Pengaduan & Kepuasan", hint: "/complaints", icon: MessageSquareWarning, permission: "complaints:view" },
  { id: "nav-ai", group: "Navigasi Modul", label: "AI Insight & Skor Risiko", hint: "/ai-insight", icon: Sparkles, permission: "ai:view" },
  { id: "nav-reports", group: "Navigasi Modul", label: "Laporan & Ekspor", hint: "/reports", icon: FileBarChart, permission: "reports:export" },
  { id: "nav-integration", group: "Navigasi Modul", label: "Integrasi Data & RBAC", hint: "/admin/integration", icon: ServerCog, permission: "integration:manage" },
];

export function CommandPalette({
  open,
  onOpenChange,
  role,
  units,
  currentQuery,
  currentPathname,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  role: UserRole;
  units: FilterUnitOption[];
  currentQuery: string;
  currentPathname: string;
}) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setTerm("");
      setActiveIdx(0);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const qSuffix = currentQuery ? `?${currentQuery}` : "";
    const mods: CommandItem[] = MODULE_ITEMS.filter((m) =>
      hasPermission(role, m.permission)
    ).map((m) => ({
      id: m.id,
      group: m.group,
      label: m.label,
      hint: m.hint,
      href: `${m.hint}${qSuffix}`,
      icon: m.icon,
    }));

    const canFilterDashboard = hasPermission(role, "dashboard:view");
    const unitItems: CommandItem[] = canFilterDashboard
      ? units.slice(0, 8).map((u) => ({
          id: `unit-${u.code}`,
          group: "Filter Cepat Unit",
          label: `Filter: ${u.shortName} — ${u.name}`,
          hint: u.code,
          href: `${currentPathname}?unit=${encodeURIComponent(u.code)}`,
          icon: Building2,
        }))
      : [];

    const actions: CommandItem[] =
      canFilterDashboard && currentQuery
        ? [
            {
              id: "action-reset",
              group: "Tindakan",
              label: "Hapus semua filter aktif",
              hint: "Reset",
              href: currentPathname,
              icon: RotateCcw,
            },
          ]
        : [];

    const all = [...mods, ...unitItems, ...actions];
    const clean = term.trim().toLowerCase();
    if (!clean) return all;
    return all.filter(
      (i) =>
        i.label.toLowerCase().includes(clean) ||
        (i.hint && i.hint.toLowerCase().includes(clean)) ||
        i.group.toLowerCase().includes(clean)
    );
  }, [term, role, units, currentQuery, currentPathname]);

  const safeActiveIdx = items.length > 0 ? Math.min(activeIdx, items.length - 1) : 0;

  function execute(item: CommandItem) {
    onOpenChange(false);
    router.push(item.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length > 0) setActiveIdx((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length > 0) {
        setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
      }
    } else if (e.key === "Enter" && items[safeActiveIdx]) {
      e.preventDefault();
      execute(items[safeActiveIdx]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[18vh] max-w-lg translate-y-0 p-0">
        <DialogTitle className="sr-only">Pencarian Cepat &amp; Navigasi</DialogTitle>
        <DialogDescription className="sr-only">
          Ketik nama halaman atau unit lalu tekan Enter untuk berpindah cepat.
        </DialogDescription>

        <div className="flex items-center border-b border-slate-200 px-3.5 pr-11">
          <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-listbox"
            aria-autocomplete="list"
            aria-activedescendant={items[safeActiveIdx]?.id}
            aria-label="Cari halaman atau filter unit"
            autoFocus
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Lompat ke halaman yang diizinkan..."
            className="w-full border-0 bg-transparent py-3 pl-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <ul
          id="cmd-listbox"
          role="listbox"
          aria-label="Daftar perintah dan halaman"
          className="max-h-72 overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <li className="px-3 py-8 text-center text-xs text-slate-600">
              Tidak ditemukan halaman atau unit yang cocok dengan &ldquo;{term}&rdquo;.
            </li>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === safeActiveIdx;
              return (
                <li
                  key={item.id}
                  id={item.id}
                  role="option"
                  aria-selected={isSelected}
                  className="list-none"
                >
                  <button
                    type="button"
                    onClick={() => execute(item)}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors duration-150 motion-reduce:transition-none",
                      isSelected
                        ? "bg-slate-100 font-medium text-slate-950"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isSelected ? "text-[#1E3A8A]" : "text-slate-500"
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.hint && (
                      <span className="shrink-0 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.hint}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600">
          <span>Gunakan ↑ ↓ untuk memilih · Enter untuk buka</span>
          <span>Esc tutup</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
