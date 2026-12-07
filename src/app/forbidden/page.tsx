import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { SwitchAccountButton } from "@/components/switch-account-button";
import { ROLE_HOME_PATH, ROLE_LABELS } from "@/lib/auth/rbac";
import { getServerSession } from "@/lib/auth/server";
import { sanitizeInternalRedirectPath } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function ForbiddenPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerSession();
  const params = await searchParams;
  const rawFrom = typeof params.from === "string" ? params.from : undefined;
  const fromPath = sanitizeInternalRedirectPath(rawFrom);

  const homeHref = session ? ROLE_HOME_PATH[session.role] : "/login";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] p-4 text-[#0F172A]">
      <main
        id="main"
        tabIndex={-1}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 focus:outline-none sm:p-8"
      >
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-[#B91C1C] ring-1 ring-inset ring-red-600/20">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="mt-4 font-heading text-lg font-semibold text-slate-950">
          Akses Halaman Dibatasi (403)
        </h1>

        <p className="mt-2 max-w-prose text-[13px] leading-relaxed text-slate-600">
          {session ? (
            <>
              Anda masuk sebagai{" "}
              <strong className="font-semibold text-slate-900">
                {ROLE_LABELS[session.role]}
              </strong>
              . Peran ini tidak memiliki izin untuk membuka{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-900">
                {fromPath ?? "halaman tersebut"}
              </code>
              .
            </>
          ) : (
            "Silakan masuk terlebih dahulu dengan akun yang memiliki hak akses sesuai."
          )}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={homeHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#172554] motion-reduce:transition-none"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Laman Utama Saya</span>
          </Link>
          {session ? (
            <SwitchAccountButton />
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
            >
              Masuk
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
