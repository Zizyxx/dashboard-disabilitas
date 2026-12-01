"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[DashboardError]", error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto my-8 max-w-xl rounded-xl border border-red-300 bg-white p-6"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#DC2626]" aria-hidden="true" />
        <div className="space-y-2">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Gagal Memuat Data Dashboard
          </h2>
          <p className="text-sm text-slate-700">
            Terjadi gangguan sementara saat memuat data. Silakan muat ulang halaman
            atau periksa konfigurasi koneksi basis data.
          </p>
          {error.digest && (
            <p className="num text-xs text-slate-500">Kode rujukan: {error.digest}</p>
          )}
          <div className="pt-2">
            <Button variant="primary" size="md" onClick={() => reset()}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Coba Muat Ulang</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
