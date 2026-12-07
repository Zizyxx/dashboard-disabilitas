import type { DisabilityKey } from "../labels";
import { ALL_ROLES, type UserRole } from "./rbac";

export const SESSION_COOKIE_NAME = "inklusif_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  unitCode: string;
  unitLabel: string;
  disabilityType?: DisabilityKey;
  exp: number;
}

let warnedMissingProdSecret = false;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const serverFallback =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (serverFallback) {
    return `inklusif-hmac-v2:${serverFallback}`;
  }
  if (
    process.env.VERCEL ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_GIT_COMMIT_SHA
  ) {
    const deployHost =
      process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
      process.env.VERCEL_URL?.trim() ||
      "vercel";
    const deployCommit =
      process.env.VERCEL_GIT_COMMIT_SHA?.trim() || "production";
    return `inklusif-vercel-hmac-v2:${deployHost}:${deployCommit}`;
  }
  if (process.env.NODE_ENV === "production" && !warnedMissingProdSecret) {
    warnedMissingProdSecret = true;
    console.warn(
      "[auth] SESSION_SECRET belum dikonfigurasi pada environment produksi; disarankan menyetel SESSION_SECRET minimal 32 karakter."
    );
  }
  return "uinjkt-inklusif-local-dev-only-hmac-2026";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const base64 = padded + "=".repeat(padLen);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const secretBytes = encoder.encode(getSessionSecret());
  return globalThis.crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  user: Omit<SessionUser, "exp">,
  ttlSeconds = SESSION_TTL_SECONDS
): Promise<string> {
  const payload: SessionUser = {
    ...user,
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(JSON.stringify(payload));
  const payloadB64 = toBase64Url(payloadBytes);
  const key = await importHmacKey();
  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64)
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionUser | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey();
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigCopy,
      encoder.encode(payloadB64)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;
    const decoded = new TextDecoder().decode(payloadBytes);
    const parsed = JSON.parse(decoded) as Partial<SessionUser>;

    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.role !== "string" ||
      !ALL_ROLES.includes(parsed.role as UserRole) ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return parsed as SessionUser;
  } catch {
    return null;
  }
}
