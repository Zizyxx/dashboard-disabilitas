"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import type { DisabilityProfileItem } from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import { DISABILITY_LABELS } from "@/lib/labels";
import { Button } from "./ui/button";

export function ProfileVerificationList({
  initialProfiles,
}: {
  initialProfiles: DisabilityProfileItem[];
}) {
  const router = useRouter();
  const [profiles, setProfiles] =
    useState<DisabilityProfileItem[]>(initialProfiles);
  useEffect(() => {
    setProfiles(initialProfiles);
  }, [initialProfiles]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleVerify(id: string) {
    setFeedback(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/profile/${id}/verify`, {
        method: "PATCH",
      });
      const json = await res.json();
      if (res.ok && json.profile) {
        setProfiles((prev) =>
          prev.map((p) => (p.id === id ? json.profile : p))
        );
        setFeedback(
          `Profil ${json.profile.studentName} berhasil diverifikasi dan notifikasi telah dikirim.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
        >
          {feedback}
        </div>
      )}

      {profiles.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
          Belum ada profil disabilitas yang tercatat.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {profiles.map((prof) => {
            const verified = prof.verificationStatus === "TERVERIFIKASI";
            return (
              <li
                key={prof.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]">
                      {prof.nim}
                    </span>
                    <span className="font-heading text-sm font-semibold text-slate-950">
                      {prof.studentName}
                    </span>
                    <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {DISABILITY_LABELS[prof.disabilityType]}
                    </span>
                    <span
                      className={
                        verified
                          ? "inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                          : "inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                      }
                    >
                      {verified ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>
                        {verified ? "Terverifikasi" : "Menunggu Verifikasi"}
                      </span>
                    </span>
                  </div>
                  <p className="max-w-prose text-xs text-slate-700">
                    <strong className="font-medium text-slate-900">
                      Preferensi Akses:
                    </strong>{" "}
                    {prof.accessPreferences}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Unit: {prof.unitName} · Diperbarui {formatDate(prof.updatedAt)}
                    {prof.verifiedBy ? ` · Oleh ${prof.verifiedBy}` : ""}
                  </p>
                </div>

                {!verified && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={busyId === prof.id}
                    onClick={() => void handleVerify(prof.id)}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {busyId === prof.id ? "Memverifikasi..." : "Verifikasi Profil"}
                    </span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
