import { NextResponse, type NextRequest } from "next/server";

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const NUMERIC_STRING_RE = /^-?\d+(\.\d+)?$/;
const MAX_RATE_BUCKETS = 5000;
const SAFE_INTERNAL_PATH_RE = /^\/[a-zA-Z0-9/_-]*(\?[a-zA-Z0-9=&_%+-]*)?$/;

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
    if (first) {
      return first.slice(0, 64).replace(/[^\w.:%-]/g, "") || "unknown";
    }
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return (realIp ? realIp.slice(0, 64).replace(/[^\w.:%-]/g, "") : "") || "unknown";
}

interface RateBucket {
  timestamps: number[];
}

const globalForRate = globalThis as unknown as {
  __rateBuckets?: Map<string, RateBucket>;
};

export function getRateBuckets(): Map<string, RateBucket> {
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
  const existing = buckets.get(key);
  const timestamps = existing
    ? existing.timestamps.filter((t) => now - t < windowMs)
    : [];

  if (timestamps.length === 0 && existing) {
    buckets.delete(key);
  }

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(key, { timestamps });
    return { allowed: false, retryAfterSec };
  }

  if (!buckets.has(key) && buckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey !== undefined) {
      buckets.delete(oldestKey);
    }
  }

  timestamps.push(now);
  buckets.set(key, { timestamps });
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimitForTest() {
  globalForRate.__rateBuckets?.clear();
}

export function verifyCsrfOrigin(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const fetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return NextResponse.json(
      { error: "Permintaan lintas situs (CSRF) ditolak." },
      { status: 403 }
    );
  }

  const allowedHosts = new Set(
    [
      req.headers.get("x-forwarded-host")?.split(",")[0],
      req.headers.get("host")?.split(",")[0],
      req.nextUrl.host,
    ]
      .map((h) => h?.trim().toLowerCase())
      .filter((h): h is string => Boolean(h))
  );

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (allowedHosts.size === 0 || !allowedHosts.has(originHost)) {
        return NextResponse.json(
          { error: "Origin permintaan tidak sesuai (CSRF ditolak)." },
          { status: 403 }
        );
      }
      return null;
    } catch {
      return NextResponse.json(
        { error: "Header Origin tidak valid." },
        { status: 403 }
      );
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      if (allowedHosts.size === 0 || !allowedHosts.has(refererHost)) {
        return NextResponse.json(
          { error: "Referer permintaan tidak sesuai (CSRF ditolak)." },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Header Referer tidak valid." },
        { status: 403 }
      );
    }
  }

  return null;
}

export function sanitizeInternalRedirectPath(
  raw: string | undefined | null
): string | null {
  if (!raw || typeof raw !== "string") return null;
  if (raw.length > 200) return null;
  if (
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.startsWith("/\\") ||
    raw.includes("\\") ||
    raw.includes("://")
  ) {
    return null;
  }
  if (!SAFE_INTERNAL_PATH_RE.test(raw)) {
    return null;
  }
  const pathnameOnly = raw.split("?")[0] ?? "";
  if (
    pathnameOnly === "/login" ||
    pathnameOnly === "/forbidden" ||
    pathnameOnly.startsWith("/api")
  ) {
    return null;
  }
  return raw;
}
