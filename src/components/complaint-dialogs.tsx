"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import {
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINT_CATEGORY_ORDER,
  COMPLAINT_STATUS_LABELS,
  DISABILITY_LABELS,
  DISABILITY_ORDER,
  URGENCY_LABELS,
  type ComplaintCategoryKey,
  type ComplaintStatusKey,
  type UrgencyKey,
} from "@/lib/labels";
import type { ClassificationResult } from "@/lib/analytics/types";
import { formatDate } from "@/lib/format";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input, Label, Textarea } from "./ui/form-primitives";
import { TicketStatusBadge, UrgencyBadge } from "./status-badge";

export interface UnitOption {
  code: string;
  shortName: string;
  name: string;
}

export function ComplaintCreateDialog({ units }: { units: UnitOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [unitCode, setUnitCode] = useState(units[0]?.code ?? "FSH");
  const [disabilityType, setDisabilityType] = useState<string>("NONE");
  const [channel, setChannel] = useState("Portal Web");
  const [category, setCategory] = useState<ComplaintCategoryKey>("DIGITAL");
  const [urgency, setUrgency] = useState<UrgencyKey>("SEDANG");

  const [aiResult, setAiResult] = useState<ClassificationResult | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAskAi() {
    if (summary.trim().length < 3 && description.trim().length < 5) {
      setError("Isi ringkasan atau deskripsi terlebih dahulu sebelum meminta saran AI.");
      return;
    }
    setError(null);
    setClassifying(true);
    try {
      const res = await fetch("/api/complaints/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `${summary}. ${description}`,
          openAgeDays: 0,
        }),
      });
      if (!res.ok) throw new Error("Gagal mengklasifikasi");
      const data = (await res.json()) as ClassificationResult;
      setAiResult(data);
      setCategory(data.category);
      setUrgency(data.urgency);
    } catch {
      setError("Gagal menghubungi layanan klasifikasi AI.");
    } finally {
      setClassifying(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          unitCode,
          category,
          urgency,
          disabilityType: disabilityType === "NONE" ? null : disabilityType,
          channel,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan pengaduan");
        return;
      }
      setSummary("");
      setDescription("");
      setAiResult(null);
      setOpen(false);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan saat menyimpan tiket.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary" size="md">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Tiket Pengaduan</span>
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Tiket Pengaduan Layanan</DialogTitle>
          <DialogDescription>
            Catat kendala layanan yang dilaporkan mahasiswa. Gunakan saran AI untuk
            mengisi kategori dan tingkat urgensi secara otomatis.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs font-medium text-red-900"
            >
              {error}
            </div>
          )}

          <div>
            <Label htmlFor="comp-summary">Ringkasan Masalah *</Label>
            <Input
              id="comp-summary"
              required
              minLength={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Contoh: Menu AIS tidak terbaca screen reader"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="comp-desc">Deskripsi Rinci *</Label>
            <Textarea
              id="comp-desc"
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan lokasi/sistem, hambatan yang dialami, dan dampaknya..."
              className="mt-1"
            />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs text-slate-700">
              {aiResult ? (
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900">
                    Saran AI ({Math.round(aiResult.confidence * 100)}%):{" "}
                    {COMPLAINT_CATEGORY_LABELS[aiResult.category]} /{" "}
                    {URGENCY_LABELS[aiResult.urgency]}
                  </p>
                  <p className="text-slate-600">{aiResult.urgencyReasons[0]}</p>
                </div>
              ) : (
                <span>Analisis teks otomatis untuk kategori & urgensi.</span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAskAi}
              disabled={classifying}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
              <span>{classifying ? "Menganalisis..." : "Minta Saran AI"}</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="comp-unit">Unit / Fakultas *</Label>
              <select
                id="comp-unit"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                {units.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.shortName} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="comp-dis">Jenis Disabilitas Terkait</Label>
              <select
                id="comp-dis"
                value={disabilityType}
                onChange={(e) => setDisabilityType(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                <option value="NONE">Umum / Tidak spesifik</option>
                {DISABILITY_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {DISABILITY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="comp-cat">Kategori</Label>
              <select
                id="comp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategoryKey)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                {COMPLAINT_CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>
                    {COMPLAINT_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="comp-urg">Tingkat Urgensi</Label>
              <select
                id="comp-urg"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyKey)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                <option value="TINGGI">Tinggi</option>
                <option value="SEDANG">Sedang</option>
                <option value="RENDAH">Rendah</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="comp-channel">Kanal Pelaporan</Label>
            <select
              id="comp-channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
            >
              <option value="Portal Web">Portal Web</option>
              <option value="WhatsApp PLD">WhatsApp PLD</option>
              <option value="Loket Layanan">Loket Layanan</option>
              <option value="Email Akademik">Email Akademik</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Tiket"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface TicketRow {
  id: string;
  ticketCode: string;
  summary: string;
  description: string;
  categoryLabel: string;
  urgency: UrgencyKey;
  status: ComplaintStatusKey;
  unitCode?: string;
  unitName: string;
  disabilityLabel: string;
  ageDays: number;
  aiCategory: ComplaintCategoryKey | null;
  aiConfidence: number | null;
  createdAt: string;
  updates: {
    id: string;
    status: ComplaintStatusKey;
    note: string;
    actor: string;
    createdAt: string;
  }[];
}

export function ComplaintManageDialog({ ticket }: { ticket: TicketRow }) {
  const router = useRouter();
  const initialCategory =
    (Object.entries(COMPLAINT_CATEGORY_LABELS).find(
      ([, label]) => label === ticket.categoryLabel
    )?.[0] as ComplaintCategoryKey | undefined) ??
    ticket.aiCategory ??
    "DIGITAL";

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ComplaintStatusKey>(ticket.status);
  const [category, setCategory] = useState<ComplaintCategoryKey>(initialCategory);
  const [urgency, setUrgency] = useState<UrgencyKey>(ticket.urgency);
  const [evidenceRef, setEvidenceRef] = useState("");
  const [note, setNote] = useState("");
  const [actor, setActor] = useState("Koordinator Layanan Inklusif");
  const [escalate, setEscalate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStatus(ticket.status);
      setCategory(initialCategory);
      setUrgency(ticket.urgency);
      setError(null);
    }
  }, [open, ticket.status, ticket.urgency, initialCategory]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/complaints/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          note,
          actor,
          escalate,
          category,
          urgency,
          evidenceRef: evidenceRef.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memperbarui tiket");
        return;
      }
      setNote("");
      setEvidenceRef("");
      setEscalate(false);
      setOpen(false);
      router.refresh();
    } catch {
      setError("Kesalahan jaringan saat memperbarui status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Kelola
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {ticket.ticketCode} — {ticket.summary}
          </DialogTitle>
          <DialogDescription>
            {ticket.unitName} • {ticket.categoryLabel} • Masuk {formatDate(ticket.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <TicketStatusBadge status={ticket.status} />
              <UrgencyBadge urgency={ticket.urgency} />
              {ticket.aiCategory && (
                <span className="text-xs text-slate-600">
                  Saran AI: {COMPLAINT_CATEGORY_LABELS[ticket.aiCategory]} (
                  {Math.round((ticket.aiConfidence ?? 0.7) * 100)}%)
                </span>
              )}
            </div>
            <p>{ticket.description}</p>
          </div>

          <form onSubmit={handleUpdate} className="space-y-3 border-t border-slate-200 pt-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Verifikasi Klasifikasi &amp; Perbarui Status Tindak Lanjut
            </p>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 p-2 text-xs text-red-900"
              >
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`cat-${ticket.id}`}>Verifikasi / Koreksi Kategori</Label>
                <select
                  id={`cat-${ticket.id}`}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintCategoryKey)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  {COMPLAINT_CATEGORY_ORDER.map((c) => (
                    <option key={c} value={c}>
                      {COMPLAINT_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor={`urg-${ticket.id}`}>Prioritas / Urgensi</Label>
                <select
                  id={`urg-${ticket.id}`}
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyKey)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  {(["TINGGI", "SEDANG", "RENDAH"] as UrgencyKey[]).map((u) => (
                    <option key={u} value={u}>
                      {URGENCY_LABELS[u]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`st-${ticket.id}`}>Status Baru</Label>
                <select
                  id={`st-${ticket.id}`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatusKey)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                >
                  {(["PROSES", "DITANGANI", "SELESAI"] as ComplaintStatusKey[]).map((s) => (
                    <option key={s} value={s}>
                      {COMPLAINT_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor={`act-${ticket.id}`}>Petugas / Unit Penindak</Label>
                <Input
                  id={`act-${ticket.id}`}
                  required
                  value={actor}
                  onChange={(e) => setActor(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor={`ev-${ticket.id}`}>Referensi Bukti Tindak Lanjut (Opsional)</Label>
              <Input
                id={`ev-${ticket.id}`}
                value={evidenceRef}
                onChange={(e) => setEvidenceRef(e.target.value)}
                placeholder="Contoh: BAST-FSH-2026-04 atau tautan dokumen perbaikan"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor={`note-${ticket.id}`}>Catatan Tindak Lanjut *</Label>
              <Textarea
                id={`note-${ticket.id}`}
                required
                minLength={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tuliskan tindakan yang telah atau sedang dilakukan..."
                className="mt-1"
              />
            </div>
            <label
              htmlFor={`esc-${ticket.id}`}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
            >
              <input
                id={`esc-${ticket.id}`}
                type="checkbox"
                checked={escalate}
                onChange={(e) => setEscalate(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
              />
              <span>
                Eskalasi tiket ke Pengelola PLD / Pimpinan (naikkan urgensi menjadi{" "}
                <strong className="text-[#B91C1C]">Tinggi</strong>)
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Tutup
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Pembaruan"}
              </Button>
            </div>
          </form>

          {ticket.updates.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-700">
                Riwayat Penanganan
              </p>
              <ul className="space-y-2">
                {ticket.updates.map((u) => (
                  <li
                    key={u.id}
                    className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {COMPLAINT_STATUS_LABELS[u.status]} — {u.actor}
                      </span>
                      <span className="text-slate-500">{formatDate(u.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{u.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
