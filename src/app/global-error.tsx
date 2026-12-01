"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-white p-6 text-slate-900">
        <div className="max-w-md space-y-3 rounded-xl border border-slate-200 p-6">
          <h1 className="text-lg font-bold text-slate-950">
            Terjadi Kesalahan Aplikasi
          </h1>
          <p className="text-sm text-slate-600">
            Permintaan tidak dapat diproses saat ini. Silakan muat ulang halaman.
          </p>
          {error.digest && (
            <p className="text-xs text-slate-500">Kode rujukan: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172554]"
          >
            Muat Ulang
          </button>
        </div>
      </body>
    </html>
  );
}
