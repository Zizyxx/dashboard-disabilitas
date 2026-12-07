"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gavel,
  Info,
  Layers,
  Plus,
  Users,
} from "lucide-react";
import type { ExplainableRecommendation } from "@/lib/analytics/types";
import {
  DECISION_STATUS_LABELS,
  type DecisionStatusKey,
  type ImprovementDecisionItem,
} from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import { RiskBadge } from "./status-badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input, Label, Textarea } from "./ui/form-primitives";

const DECISION_STATUSES: DecisionStatusKey[] = [
  "DITETAPKAN",
  "DALAM_PELAKSANAAN",
  "SELESAI",
];

export function AiRecommendationActionsView({
  recommendations,
  initialReviewedIds,
  canManageDecisions,
}: {
  recommendations: ExplainableRecommendation[];
  initialReviewedIds: string[];
  canManageDecisions: boolean;
}) {
  const router = useRouter();
  const [reviewedIds, setReviewedIds] = useState<string[]>(initialReviewedIds);
  useEffect(() => {
    setReviewedIds(initialReviewedIds);
  }, [initialReviewedIds]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedRec, setSelectedRec] =
    useState<ExplainableRecommendation | null>(null);
  const [picUnit, setPicUnit] = useState("");
  const [directive, setDirective] = useState("");
  const [savingDecision, setSavingDecision] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleMarkReviewed(recId: string) {
    setBusyId(recId);
    setFeedback(null);
    try {
      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "review_insight", insightId: recId }),
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.reviewedInsightIds)) {
        setReviewedIds(json.reviewedInsightIds);
        setFeedback("Rekomendasi ditandai sudah ditinjau.");
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  function openDecisionModal(rec: ExplainableRecommendation) {
    setSelectedRec(rec);
    setPicUnit(rec.unitName ? `Koordinator ${rec.unitName}` : "PUSTIPANDA & PLD");
    setDirective(rec.action);
  }

  async function handleCreateDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRec) return;
    setSavingDecision(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_decision",
          insightId: selectedRec.id,
          insightTitle: selectedRec.title,
          priority: selectedRec.priorityLevel,
          picUnit,
          directive,
        }),
      });
      const json = await res.json();
      if (res.ok && json.decision) {
        if (!reviewedIds.includes(selectedRec.id)) {
          setReviewedIds((prev) => [...prev, selectedRec.id]);
        }
        setSelectedRec(null);
        setFeedback(
          `Keputusan perbaikan ${json.decision.decisionCode} ditetapkan untuk ${json.decision.picUnit}.`
        );
        router.refresh();
      }
    } finally {
      setSavingDecision(false);
    }
  }

  if (recommendations.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
        Belum ada rekomendasi perbaikan mendesak pada filter saat ini.
      </p>
    );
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

      <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {recommendations.map((rec, idx) => {
          const reviewed = reviewedIds.includes(rec.id);
          return (
            <li key={rec.id} className="p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#1E3A8A]">
                      #{idx + 1}
                    </span>
                    <h3 className="font-heading text-sm font-semibold text-slate-950 sm:text-[15px]">
                      {rec.title}
                    </h3>
                    <RiskBadge level={rec.priorityLevel} />
                    <span
                      className={
                        reviewed
                          ? "inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                          : "inline-flex items-center gap-1 rounded-sm bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      }
                    >
                      {reviewed ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{reviewed ? "Sudah Ditinjau" : "Belum Ditinjau"}</span>
                    </span>
                  </div>

                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span>{rec.unitName ?? "Lintas Unit"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>{rec.dimension}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span className="num font-medium text-slate-800">
                        {rec.affectedStudents} mahasiswa terdampak
                      </span>
                    </span>
                  </p>
                </div>

                <span className="num inline-flex shrink-0 rounded-sm bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-200">
                  Skor {rec.priorityScore}/100
                </span>
              </div>

              <p className="mt-2.5 max-w-prose text-[13px] leading-relaxed text-slate-700">
                {rec.action}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <details className="text-xs text-slate-600">
                  <summary className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#1E3A8A] hover:underline">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dasar metrik &amp; bukti data ({rec.evidence.length})</span>
                  </summary>
                  <ul className="mt-2 space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                    {rec.evidence.map((ev, eIdx) => (
                      <li key={eIdx} className="flex flex-wrap items-baseline gap-x-1.5">
                        <span className="font-medium text-slate-800">{ev.metric}:</span>
                        <span className="num font-semibold text-[#B91C1C]">{ev.value}</span>
                        <span className="text-slate-600">
                          (ambang {ev.threshold} · {ev.source})
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>

                {canManageDecisions && (
                  <div className="flex flex-wrap items-center gap-2">
                    {!reviewed && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === rec.id}
                        onClick={() => void handleMarkReviewed(rec.id)}
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tandai Ditinjau</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => openDecisionModal(rec)}
                    >
                      <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tetapkan Keputusan</span>
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <Dialog
        open={selectedRec !== null}
        onOpenChange={(open) => !open && setSelectedRec(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tetapkan Keputusan Perbaikan</DialogTitle>
            <DialogDescription>
              {selectedRec?.title} (Prioritas {selectedRec?.priorityLevel})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateDecision} className="space-y-4">
            <div>
              <Label htmlFor="dec-pic">PIC / Unit Penanggung Jawab</Label>
              <Input
                id="dec-pic"
                required
                minLength={2}
                value={picUnit}
                onChange={(e) => setPicUnit(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="dec-dir">Arahan Kebijakan &amp; Tindak Lanjut</Label>
              <Textarea
                id="dec-dir"
                required
                minLength={10}
                value={directive}
                onChange={(e) => setDirective(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedRec(null)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={savingDecision}>
                {savingDecision ? "Menetapkan..." : "Simpan Keputusan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ImprovementDecisionsList({
  initialDecisions,
  canManageDecisions,
}: {
  initialDecisions: ImprovementDecisionItem[];
  canManageDecisions: boolean;
}) {
  const router = useRouter();
  const [decisions, setDecisions] =
    useState<ImprovementDecisionItem[]>(initialDecisions);
  useEffect(() => {
    setDecisions(initialDecisions);
  }, [initialDecisions]);
  const [statusMap, setStatusMap] = useState<Record<string, DecisionStatusKey>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<"Tinggi" | "Sedang" | "Rendah">(
    "Tinggi"
  );
  const [newPic, setNewPic] = useState("");
  const [newDir, setNewDir] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleUpdate(row: ImprovementDecisionItem) {
    setMsg(null);
    setBusyId(row.id);
    const nextStatus = statusMap[row.id] ?? row.status;
    const nextNote = (noteMap[row.id] ?? "").trim() || row.progressNote;
    try {
      const res = await fetch(`/api/decisions/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, progressNote: nextNote }),
      });
      const json = await res.json();
      if (res.ok && json.decision) {
        setDecisions((prev) =>
          prev.map((d) => (d.id === row.id ? json.decision : d))
        );
        setMsg(`Pelaksanaan ${row.decisionCode} diperbarui.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCreating(true);
    try {
      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_decision",
          insightTitle: newTitle,
          priority: newPriority,
          picUnit: newPic,
          directive: newDir,
        }),
      });
      const json = await res.json();
      if (res.ok && json.decision) {
        setDecisions((prev) => [json.decision, ...prev]);
        setNewTitle("");
        setNewPic("");
        setNewDir("");
        setMsg(`Keputusan ${json.decision.decisionCode} ditambahkan.`);
        router.refresh();
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
        >
          {msg}
        </div>
      )}

      {canManageDecisions && (
        <details className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Keputusan Perbaikan Baru</span>
          </summary>

          <form onSubmit={handleCreateManual} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="man-dec-title">Judul Keputusan / Kebijakan</Label>
                <Input
                  id="man-dec-title"
                  required
                  minLength={5}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Pengadaan Lift Suara Gedung FSH"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="man-dec-prio">Prioritas</Label>
                <select
                  id="man-dec-prio"
                  value={newPriority}
                  onChange={(e) =>
                    setNewPriority(e.target.value as "Tinggi" | "Sedang" | "Rendah")
                  }
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  <option value="Tinggi">Tinggi</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Rendah">Rendah</option>
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="man-dec-pic">PIC / Unit Pelaksana</Label>
              <Input
                id="man-dec-pic"
                required
                minLength={2}
                value={newPic}
                onChange={(e) => setNewPic(e.target.value)}
                placeholder="Contoh: Bagian Umum Rektorat & FSH"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="man-dec-dir">Arahan Perbaikan</Label>
              <Textarea
                id="man-dec-dir"
                required
                minLength={10}
                value={newDir}
                onChange={(e) => setNewDir(e.target.value)}
                placeholder="Tuliskan instruksi konkret, target waktu, dan indikator selesai..."
                className="mt-1"
              />
            </div>
            <Button type="submit" variant="primary" size="sm" disabled={creating}>
              {creating ? "Menyimpan..." : "Tetapkan Prioritas"}
            </Button>
          </form>
        </details>
      )}

      {decisions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
          Belum ada keputusan perbaikan yang ditetapkan.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {decisions.map((row) => {
            const selectedStatus = statusMap[row.id] ?? row.status;
            return (
              <li key={row.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num font-semibold text-[#1E3A8A]">
                      {row.decisionCode}
                    </span>
                    <span className="font-heading text-sm font-semibold text-slate-950">
                      {row.insightTitle}
                    </span>
                    <RiskBadge level={row.priority} />
                  </div>
                  <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                    {DECISION_STATUS_LABELS[row.status]}
                  </span>
                </div>

                <p className="max-w-prose text-xs text-slate-700">{row.directive}</p>
                <p className="text-[11px] text-slate-500">
                  PIC: <strong className="text-slate-800">{row.picUnit}</strong> ·
                  Ditetapkan oleh {row.decidedBy} · Diperbarui {formatDate(row.updatedAt)}
                </p>

                {canManageDecisions ? (
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                    <select
                      aria-label={`Ubah status pelaksanaan ${row.decisionCode}`}
                      value={selectedStatus}
                      onChange={(e) =>
                        setStatusMap((prev) => ({
                          ...prev,
                          [row.id]: e.target.value as DecisionStatusKey,
                        }))
                      }
                      className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                    >
                      {DECISION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {DECISION_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <Input
                      aria-label={`Catatan pelaksanaan ${row.decisionCode}`}
                      value={noteMap[row.id] ?? row.progressNote}
                      onChange={(e) =>
                        setNoteMap((prev) => ({
                          ...prev,
                          [row.id]: e.target.value,
                        }))
                      }
                      className="h-8 flex-1 text-xs"
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busyId === row.id}
                      onClick={() => void handleUpdate(row)}
                    >
                      {busyId === row.id ? "Menyimpan..." : "Pantau / Perbarui"}
                    </Button>
                  </div>
                ) : (
                  <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong className="font-medium text-slate-900">Progres:</strong>{" "}
                    {row.progressNote}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
