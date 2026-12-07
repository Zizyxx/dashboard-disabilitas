"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  UserCheck,
} from "lucide-react";
import {
  canAccessRoute,
  ROLE_DESCRIPTIONS,
  ROLE_HOME_PATH,
  ROLE_SHORT_LABELS,
  type UserRole,
} from "@/lib/auth/rbac";
import type { PublicDemoAccount } from "@/lib/auth/users";
import { sanitizeInternalRedirectPath } from "@/lib/security";
import { Button } from "./ui/button";
import { Input, Label } from "./ui/form-primitives";

export function LoginForm({
  demoAccounts,
  nextPath,
}: {
  demoAccounts: PublicDemoAccount[];
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      let json: {
        error?: string;
        redirectTo?: string;
        user?: { role?: UserRole };
      } = {};
      try {
        json = (await res.json()) as typeof json;
      } catch {
        // Respons non-JSON (misalnya HTTP 500/502 dari gateway)
      }
      if (!res.ok) {
        setError(
          json.error ??
            `Gagal masuk (HTTP ${res.status}). Periksa kembali email dan kata sandi.`
        );
        return;
      }
      const userRole = json.user?.role;
      if (!userRole) {
        setError("Respons autentikasi tidak lengkap. Silakan coba lagi.");
        return;
      }
      const roleHome = json.redirectTo ?? ROLE_HOME_PATH[userRole] ?? "/";
      const safeNext = sanitizeInternalRedirectPath(nextPath);
      const nextPathname = safeNext ? safeNext.split("?")[0] ?? "" : "";
      const target =
        safeNext && canAccessRoute(userRole, nextPathname) ? safeNext : roleHome;
      router.push(target);
      router.refresh();
    } catch {
      setError("Koneksi ke server autentikasi terganggu.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitCredentials(email, password);
  }

  function handleQuickDemo(account: PublicDemoAccount, signInImmediately: boolean) {
    setEmail(account.email);
    setPassword(account.demoPasswordHint);
    if (signInImmediately) {
      void submitCredentials(account.email, account.demoPasswordHint);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Kolom Kiri — Form Masuk Resmi */}
      <section
        aria-label="Formulir masuk sistem"
        data-card="surface"
        className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5"
      >
        <div className="border-b border-slate-100 pb-4">
          <div className="inline-flex items-center gap-2 rounded-sm bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Akses Berbasis Peran (RBAC)</span>
          </div>
          <h1 className="mt-3 font-heading text-xl font-semibold text-slate-950">
            Masuk ke Layanan Inklusif
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Gunakan akun kampus UIN Syarif Hidayatullah Jakarta untuk mengakses portal sesuai peran Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <Label htmlFor="login-email">Email Institusi</Label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@uinjkt.ac.id"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="login-password">Kata Sandi</Label>
            <div className="relative mt-1.5">
              <KeyRound
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute right-2 top-1.5 cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 motion-reduce:transition-none"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            <span>{loading ? "Memverifikasi..." : "Masuk ke Sistem"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </section>

      {/* Kolom Kanan — Akun Simulasi 6 Peran untuk Uji RBAC */}
      <section
        aria-label="Akun demo enam peran pengguna"
        data-card="surface"
        data-sample="true"
        className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-base font-semibold text-slate-950">
              <UserCheck className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
              <span>Akun Simulasi Peran Pengguna (Demo Penelitian)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Setiap peran diarahkan ke laman berbeda dengan batas izin tersendiri (sandi default:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-900">
                uin12345
              </code>
              ).
            </p>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-slate-100" role="list">
          {demoAccounts.map((acc) => (
            <li
              key={acc.id}
              className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#1E3A8A] ring-1 ring-inset ring-slate-200">
                    {ROLE_SHORT_LABELS[acc.role]}
                  </span>
                  <span className="text-[13px] font-semibold text-slate-950">
                    {acc.name}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{ROLE_DESCRIPTIONS[acc.role]}</p>
                <p className="num text-[11px] text-slate-500">
                  {acc.email} · Laman utama: <strong className="text-slate-700">{ROLE_HOME_PATH[acc.role]}</strong>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleQuickDemo(acc, false)}
                >
                  Isi
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleQuickDemo(acc, true)}
                >
                  <span>Masuk</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
