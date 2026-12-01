import { describe, expect, it } from "vitest";
import { toCsv } from "./export/csv";
import { parseFilters } from "./filters";
import {
  checkRateLimit,
  resetRateLimitForTest,
  sanitizeSpreadsheetCell,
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

  it("menerapkan rate limiting sliding window per key", () => {
    resetRateLimitForTest();
    expect(checkRateLimit("ip-1", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("ip-1", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("ip-1", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(checkRateLimit("ip-2", 2, 60_000).allowed).toBe(true);
  });
});
