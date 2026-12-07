import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { toCsv } from "./export/csv";
import { parseFilters } from "./filters";
import {
  checkRateLimit,
  getRateBuckets,
  resetRateLimitForTest,
  sanitizeInternalRedirectPath,
  sanitizeSpreadsheetCell,
  verifyCsrfOrigin,
} from "./security";

describe("Security & QA Safeguards", () => {
  it("mencegah formula injection pada sel CSV/Excel tanpa merusak angka negatif", () => {
    expect(sanitizeSpreadsheetCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(sanitizeSpreadsheetCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(sanitizeSpreadsheetCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
    expect(sanitizeSpreadsheetCell("-2+3")).toBe("'-2+3");
    expect(sanitizeSpreadsheetCell("-42.5")).toBe("-42.5");
    expect(sanitizeSpreadsheetCell(-42)).toBe(-42);
    expect(sanitizeSpreadsheetCell("Teks biasa")).toBe("Teks biasa");

    const csv = toCsv(["Ringkasan"], [["=HYPERLINK(\"http://evil\",\"Klik\")"]]);
    expect(csv).toContain("\"'=HYPERLINK(");
  });

  it("membatasi panjang dan karakter kontrol pada filter pencarian q", () => {
    const dirty = "abc\u0000\u0007" + "x".repeat(200);
    const f = parseFilters({ q: dirty, period: "invalid" as unknown as string });
    expect(f.q?.length).toBe(120);
    expect(f.q?.includes("\u0000")).toBe(false);
    expect(f.period).toBe("6m");
  });

  it("menerapkan rate limiting sliding window per key dan membatasi pertumbuhan bucket", () => {
    resetRateLimitForTest();
    expect(checkRateLimit("ip-1", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("ip-1", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("ip-1", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(checkRateLimit("ip-2", 2, 60_000).allowed).toBe(true);

    for (let i = 0; i < 5100; i++) {
      checkRateLimit(`flood-${i}`, 2, 60_000);
    }
    expect(getRateBuckets().size).toBeLessThanOrEqual(5000);
  });

  it("memvalidasi path redirect internal dan menolak jalur berbahaya atau open redirect", () => {
    expect(sanitizeInternalRedirectPath("/complaints?period=3m")).toBe(
      "/complaints?period=3m"
    );
    expect(sanitizeInternalRedirectPath("//evil.example")).toBeNull();
    expect(sanitizeInternalRedirectPath("/\\evil.example")).toBeNull();
    expect(sanitizeInternalRedirectPath("https://evil.example")).toBeNull();
    expect(sanitizeInternalRedirectPath("/login")).toBeNull();
    expect(sanitizeInternalRedirectPath("/forbidden?from=/students")).toBeNull();
    expect(sanitizeInternalRedirectPath("/api/export/students")).toBeNull();
  });

  it("menolak permintaan POST lintas-origin (CSRF) dan menerima same-origin", () => {
    const blockedOrigin = new NextRequest("http://localhost:3000/api/complaints", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://attacker.example",
      },
    });
    expect(verifyCsrfOrigin(blockedOrigin)?.status).toBe(403);

    const blockedCrossSite = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(verifyCsrfOrigin(blockedCrossSite)?.status).toBe(403);

    const sameOrigin = new NextRequest("http://localhost:3000/api/complaints", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(verifyCsrfOrigin(sameOrigin)).toBeNull();
  });
});
