"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck } from "lucide-react";
import type { NotificationItem } from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

export function NotificationBell({
  initialItems,
}: {
  initialItems: NotificationItem[];
}) {
  const [items, setItems] = useState<NotificationItem[]>(initialItems);
  const [busy, setBusy] = useState(false);

  const unreadCount = items.filter((n) => !n.read).length;

  async function refresh() {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.notifications)) setItems(json.notifications);
    }
  }

  async function markOne(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
      if (res.ok) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, read: true } : item))
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function markAll() {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", { method: "PATCH" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.notifications)) {
          setItems(json.notifications);
        } else {
          setItems((prev) => prev.map((item) => ({ ...item, read: true })));
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover onOpenChange={(open) => open && void refresh()}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
          className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 motion-reduce:transition-none"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#DC2626]"
              aria-hidden="true"
            />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 sm:w-96">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <p className="font-heading text-sm font-semibold text-slate-950">
              Notifikasi Sistem
            </p>
            <p className="num text-[11px] text-slate-600">
              {unreadCount} belum dibaca
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={markAll}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tandai semua</span>
            </button>
          )}
        </div>

        <ul
          role="list"
          className="max-h-80 divide-y divide-slate-100 overflow-y-auto"
        >
          {items.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-slate-600">
              Belum ada notifikasi untuk akun Anda.
            </li>
          ) : (
            items.slice(0, 10).map((n) => (
              <li
                key={n.id}
                className={n.read ? "bg-white px-4 py-3" : "bg-blue-50/40 px-4 py-3"}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-slate-950">
                      {n.title}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{formatDate(n.createdAt)}</span>
                      {n.linkHref && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Link
                            href={n.linkHref}
                            className="font-medium text-[#1E3A8A] hover:underline"
                          >
                            Buka modul
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void markOne(n.id)}
                      aria-label={`Tandai notifikasi ${n.title} sudah dibaca`}
                      title="Tandai sudah dibaca"
                      className="shrink-0 cursor-pointer rounded-md p-1 text-[#1E3A8A] transition-colors duration-150 hover:bg-blue-100 motion-reduce:transition-none"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
