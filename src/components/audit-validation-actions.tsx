"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw } from "lucide-react";
import type { AuditValidationStatus } from "@/lib/data/demo-store";
import { Button } from "./ui/button";

export function AuditValidationBadge({
  status,
}: {
  status: AuditValidationStatus;
}) {
  if (status === "TERVALIDASI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Tervalidasi</span>
      </span>
    );
  }
  if (status === "PERLU_REVISI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B91C1C] ring-1 ring-inset ring-red-600/20">
        <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Perlu Verifikasi Ulang</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20">
      <span>Menunggu Validasi</span>
    </span>
  );
}

export function AuditValidationActions({
  type,
  auditId,
  currentStatus,
  canValidate,
}: {
  type: "physical" | "digital";
  auditId: string;
  currentStatus: AuditValidationStatus;
  canValidate: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<AuditValidationStatus>(currentStatus);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStatus(currentStatus);
  }, [currentStatus]);

  async function submitValidation(nextStatus: "TERVALIDASI" | "PERLU_REVISI") {
    setBusy(true);
    try {
      const res = await fetch("/api/audits/validate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          auditId,
          status: nextStatus,
          note:
            nextStatus === "TERVALIDASI"
              ? "Temuan & bukti inspeksi tervalidasi oleh pengelola layanan."
              : "Temuan membutuhkan pemeriksaan ulang dan bukti lapangan tambahan.",
        }),
      });
      if (res.ok) {
        setStatus(nextStatus);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <AuditValidationBadge status={status} />
      {canValidate && (
        <>
          {status !== "TERVALIDASI" && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => submitValidation("TERVALIDASI")}
            >
              <span>Validasi Temuan</span>
            </Button>
          )}
          {status !== "PERLU_REVISI" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => submitValidation("PERLU_REVISI")}
            >
              <span>Verifikasi Ulang</span>
            </Button>
          )}
        </>
      )}
    </div>
  );
}
