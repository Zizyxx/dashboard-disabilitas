import Link from "next/link";
import { ROLE_HOME_PATH } from "@/lib/auth/rbac";
import { getServerSession } from "@/lib/auth/server";

export default async function NotFoundPage() {
  const session = await getServerSession();
  const homeHref = session ? ROLE_HOME_PATH[session.role] : "/login";

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
        404 — Halaman Tidak Ditemukan
      </p>
      <h1 className="mt-2 font-heading text-2xl font-extrabold text-slate-900">
        Modul yang Anda cari tidak tersedia
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Periksa kembali alamat tautan atau kembali ke halaman utama sesuai peran Anda.
      </p>
      <Link
        href={homeHref}
        className="mt-5 inline-flex h-9 items-center rounded-lg bg-[#1E3A8A] px-4 text-sm font-semibold text-white hover:bg-[#172554]"
      >
        Kembali ke Laman Utama
      </Link>
    </div>
  );
}
