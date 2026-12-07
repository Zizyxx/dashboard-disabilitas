import Image from "next/image";
import { Accessibility } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { PUBLIC_DEMO_ACCOUNTS } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextPath = typeof params.next === "string" ? params.next : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/uin-logo.png"
              alt="Logo UIN Syarif Hidayatullah Jakarta"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 object-contain"
              priority
            />
            <div>
              <p className="font-heading text-[13px] font-semibold leading-tight text-slate-950">
                Dashboard Tata Kelola Layanan Inklusif
              </p>
              <p className="text-[11px] leading-tight text-slate-600">
                UIN Syarif Hidayatullah Jakarta
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <Accessibility className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
            <span className="hidden sm:inline">Standar WCAG 2.1 AA</span>
          </span>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 focus:outline-none sm:px-6"
      >
        <div className="w-full">
          <LoginForm demoAccounts={PUBLIC_DEMO_ACCOUNTS} nextPath={nextPath} />
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Pusat Layanan Disabilitas (PLD) · UIN Syarif Hidayatullah Jakarta</span>
          <span>Sesi terlindungi cookie HttpOnly bertanda tangan HMAC-SHA256</span>
        </div>
      </footer>
    </div>
  );
}
