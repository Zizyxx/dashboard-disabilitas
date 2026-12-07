"use client";

import { useEffect } from "react";

interface StoredA11yPrefs {
  scale?: number;
  highContrast?: boolean;
  focusStrong?: boolean;
  reduceMotion?: boolean;
}

export function A11yBoot() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem("a11y-prefs");
      if (!raw) return;
      const p = JSON.parse(raw) as StoredA11yPrefs;
      const root = document.documentElement;
      if (p.scale && [100, 112.5, 125, 150].includes(p.scale)) {
        root.style.fontSize = `${16 * (p.scale / 100)}px`;
      }
      root.classList.toggle("hc", Boolean(p.highContrast));
      root.classList.toggle("focus-strong", Boolean(p.focusStrong));
      root.classList.toggle("reduce-motion", Boolean(p.reduceMotion));
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, []);

  return null;
}
