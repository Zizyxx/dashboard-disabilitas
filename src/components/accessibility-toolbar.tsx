"use client";

import { useEffect, useState } from "react";
import { Eye, Focus, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface A11yPrefs {
  scale: 100 | 112.5 | 125 | 150;
  highContrast: boolean;
  focusStrong: boolean;
  reduceMotion: boolean;
}

const DEFAULT_PREFS: A11yPrefs = {
  scale: 100,
  highContrast: false,
  focusStrong: false,
  reduceMotion: false,
};

const SCALES: { value: A11yPrefs["scale"]; label: string; title: string }[] = [
  { value: 100, label: "100%", title: "Ukuran teks normal (100%)" },
  { value: 112.5, label: "112%", title: "Ukuran teks sedang (112,5%)" },
  { value: 125, label: "125%", title: "Ukuran teks besar (125%)" },
  { value: 150, label: "150%", title: "Ukuran teks ekstra besar (150%)" },
];

function applyPrefs(p: A11yPrefs) {
  const root = document.documentElement;
  root.style.fontSize = `${16 * (p.scale / 100)}px`;
  root.classList.toggle("hc", p.highContrast);
  root.classList.toggle("focus-strong", p.focusStrong);
  root.classList.toggle("reduce-motion", p.reduceMotion);
}

export function AccessibilityToolbar() {
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_PREFS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem("a11y-prefs");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
        const next: A11yPrefs = {
          scale:
            parsed.scale && [100, 112.5, 125, 150].includes(parsed.scale)
              ? parsed.scale
              : 100,
          highContrast: Boolean(parsed.highContrast),
          focusStrong: Boolean(parsed.focusStrong),
          reduceMotion: Boolean(parsed.reduceMotion),
        };
        setPrefs(next);
        applyPrefs(next);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  function update(patch: Partial<A11yPrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    applyPrefs(next);
    try {
      localStorage.setItem("a11y-prefs", JSON.stringify(next));
    } catch {
      // Abaikan
    }
  }

  function resetAll() {
    setPrefs(DEFAULT_PREFS);
    applyPrefs(DEFAULT_PREFS);
    try {
      localStorage.removeItem("a11y-prefs");
    } catch {
      // Abaikan
    }
  }

  const hasCustom =
    mounted &&
    (prefs.scale !== 100 ||
      prefs.highContrast ||
      prefs.focusStrong ||
      prefs.reduceMotion);

  return (
    <div
      role="group"
      aria-label="Pengaturan aksesibilitas"
      className="space-y-3"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <p className="font-heading text-sm font-bold text-slate-900">
          Preferensi Aksesibilitas
        </p>
        {hasCustom && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
            aria-label="Reset pengaturan aksesibilitas"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-slate-700">Ukuran Teks</p>
        <div
          className="grid grid-cols-4 gap-1.5"
          role="group"
          aria-label="Skala ukuran teks"
        >
          {SCALES.map((s) => {
            const active = mounted ? prefs.scale === s.value : s.value === 100;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => update({ scale: s.value })}
                aria-pressed={active}
                title={s.title}
                aria-label={s.title}
                className={cn(
                  "num rounded-md border py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-[#1E3A8A] bg-[#1E3A8A] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
        <p className="text-xs font-medium text-slate-700">Mode Tampilan & Navigasi</p>

        <button
          type="button"
          onClick={() => update({ highContrast: !prefs.highContrast })}
          aria-pressed={mounted ? prefs.highContrast : false}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
            mounted && prefs.highContrast
              ? "border-slate-950 bg-slate-950 text-white"
              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kontras Tinggi</span>
          </span>
          <span>{mounted && prefs.highContrast ? "Aktif" : "Mati"}</span>
        </button>

        <button
          type="button"
          onClick={() => update({ focusStrong: !prefs.focusStrong })}
          aria-pressed={mounted ? prefs.focusStrong : false}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
            mounted && prefs.focusStrong
              ? "border-[#1E3A8A] bg-[#1E3A8A] text-white"
              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Focus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fokus Keyboard Tegas</span>
          </span>
          <span>{mounted && prefs.focusStrong ? "Aktif" : "Mati"}</span>
        </button>

        <button
          type="button"
          onClick={() => update({ reduceMotion: !prefs.reduceMotion })}
          aria-pressed={mounted ? prefs.reduceMotion : false}
          className={cn(
            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
            mounted && prefs.reduceMotion
              ? "border-[#1E3A8A] bg-[#1E3A8A] text-white"
              : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kurangi Animasi</span>
          </span>
          <span>{mounted && prefs.reduceMotion ? "Aktif" : "Mati"}</span>
        </button>
      </div>
    </div>
  );
}
