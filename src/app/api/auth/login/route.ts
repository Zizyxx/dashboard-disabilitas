import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ROLE_HOME_PATH } from "@/lib/auth/rbac";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
} from "@/lib/auth/session";
import { verifyUserCredentials } from "@/lib/auth/users";
import { checkRateLimit, getClientIp, verifyCsrfOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid").max(120),
  password: z.string().min(4, "Kata sandi minimal 4 karakter").max(120),
});

export async function POST(req: NextRequest) {
  const csrfError = verifyCsrfOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`auth-login-ip:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const acctLimit = checkRateLimit(`auth-login-acct:${normalizedEmail}`, 15, 60_000);
  if (!acctLimit.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk untuk akun ini. Coba beberapa saat lagi." },
      { status: 429, headers: { "Retry-After": String(acctLimit.retryAfterSec) } }
    );
  }

  const user = verifyUserCredentials(normalizedEmail, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { error: "Email atau kata sandi salah." },
      { status: 401 }
    );
  }

  let token: string;
  try {
    token = await signSessionToken(user);
  } catch (err) {
    console.error("[POST /api/auth/login] signSessionToken failed:", err);
    return NextResponse.json(
      { error: "Konfigurasi sesi server belum siap. Hubungi administrator sistem." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  const res = NextResponse.json(
    {
      user,
      redirectTo: ROLE_HOME_PATH[user.role],
    },
    { headers: { "Cache-Control": "no-store" } }
  );

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
