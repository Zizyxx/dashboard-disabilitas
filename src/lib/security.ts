import type { NextRequest } from "next/server";

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const NUMERIC_STRING_RE = /^-?\d+(\.\d+)?$/;

/**
 * Mencegah CSV/Excel Formula Injection dengan menambahkan awalan kutip tunggal
 * jika nilai teks diawali karakter eksekusi rumus (=, +, -, @, tab, CR)
 * kecuali bilangan numerik murni.
 */
export function sanitizeSpreadsheetCell(
  value: unknown
): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  const str = String(value);
  if (FORMULA_PREFIX_RE.test(str) && !NUMERIC_STRING_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

interface RateBucket {
  timestamps: number[];
}

const globalForRate = globalThis as unknown as {
  __rateBuckets?: Map<string, RateBucket>;
};

function getRateBuckets(): Map<string, RateBucket> {
  if (!globalForRate.__rateBuckets) {
    globalForRate.__rateBuckets = new Map();
  }
  return globalForRate.__rateBuckets;
}

export function checkRateLimit(
  key: string,
  maxRequests: number = 30,
  windowMs: number = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const buckets = getRateBuckets();
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimitForTest() {
  globalForRate.__rateBuckets?.clear();
}
