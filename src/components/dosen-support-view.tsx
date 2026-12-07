"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  Send,
  Users,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import type { DosenSupportRecord } from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import type { UnitOption } from "./complaint-dialogs";
import { Button } from "./ui/button";
import { Input, Label, Textarea } from "./ui/form-primitives";
import { Panel, PanelHeader } from "./ui/panel";

const ACCOMMODATION_PRESETS = [
  "Slide Berstruktur & Deskripsi Alt-Text Gambar",
  "Materi PDF Non-Scan / OCR Ramah Screen Reader",
  "Takarir / Transkrip Rekaman Kuliah Daring",
  "Perpanjangan Waktu Ujian (+25%)",
  "Koordinasi Juru Bahasa Isyarat / Pendamping Kelas",
];

export function DosenSupportView({
  user,
  units,
  initialRecords,
  canManageSupport = false,
}: {
  user: SessionUser;
  units: UnitOption[];
  initialRecords: DosenSupportRecord[];
  canManageSupport?: boolean;
}) {
  const router = useRouter();
  const [records, setRecords] = useState<DosenSupportRecord[]>(initialRecords);
  const [unitCode, setUnitCode] = useState(user.unitCode || units[0]?.code || "FITK");
  const [courseName, setCourseName] = useState("");
  const [accommodationType, setAccommodationType] = useState(ACCOMMODATION_PRESETS[0]);
  const [studentCount, setStudentCount] = useState(1);
  const [notes, setNotes] = useState("");
  const [needsPldFacilitation, setNeedsPldFacilitation] = useState(false);
  const [pldReplyNotes, setPldReplyNotes] = useState<Record<string, string>>({});
  const [fulfillBusyId, setFulfillBusyId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleFulfillPld(
    rec: DosenSupportRecord,
    nextStatus: "AKTIF" | "SELESAI"
  ) {
    setFeedback(null);
    setFulfillBusyId(rec.id);
    try {
      const pldResponse =
        (pldReplyNotes[rec.id] ?? "").trim() ||
        "Fasilitasi tambahan PLD telah diverifikasi dan dialokasikan untuk perkuliahan.";
      const res = await fetch(`/api/dosen-support/${rec.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, pldResponse }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Gagal memperbarui status fasilitasi PLD.",
        });
        return;
      }
      setRecords((prev) =>
        prev.map((item) => (item.id === rec.id ? json.record : item))
      );
      setFeedback({
        type: "ok",
        text: `Status fasilitasi ${rec.courseName} diperbarui menjadi ${nextStatus}.`,
      });
      router.refresh();
    } finally {
      setFulfillBusyId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/dosen-support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitCode,
          courseName,
          accommodationType,
          studentCount,
          notes,
          needsPldFacilitation,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Gagal mencatat dukungan pembelajaran inklusif.",
        });
        return;
      }
      setRecords((prev) => [json.record, ...prev]);
      setCourseName("");
      setNotes("");
      setNeedsPldFacilitation(false);
      setFeedback({
        type: "ok",
        text: needsPldFacilitation
          ? "Catatan dukungan & permintaan fasilitasi tambahan telah dikirim ke Pengelola PLD."
          : "Catatan dukungan pembelajaran inklusif telah tersimpan.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "err",
        text: "Gagal terhubung ke server saat menyimpan catatan.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Dukungan Pembelajaran Inklusif (Dosen Pengampu)
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Catat penyesuaian bahan ajar, evaluasi, dan akomodasi kelas bagi mahasiswa penyandang disabilitas.
          </p>
        </div>
        <Link
          href="/portal"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
        >
          <span>Buka Portal Pengaduan</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <Panel>
        <PanelHeader
          title="Panduan Pembelajaran Inklusif (Dosen &amp; PLD)"
          description="Acuan penyesuaian perkuliahan yang dapat diterapkan mandiri maupun bersama tim PLD."
          icon={<BookOpenCheck className="h-4 w-4" />}
        />
        <div className="grid grid-cols-1 gap-3 text-xs text-slate-700 md:grid-cols-3">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">1. Materi &amp; e-Semesta</p>
            <p className="mt-1">
              Gunakan PDF berbasis teks (non-scan), struktur heading berurutan, dan alt-text pada grafik/gambar.
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">2. Evaluasi &amp; Ujian</p>
            <p className="mt-1">
              Berikan perpanjangan waktu +25% atau format soal digital ramah screen reader bagi mahasiswa terdaftar.
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-slate-900">3. Fasilitasi Tambahan PLD</p>
            <p className="mt-1">
              Centang opsi permintaan fasilitasi pada formulir bila kelas memerlukan JBI, relawan pendamping, atau konversi OCR.
            </p>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Catat Dukungan Perkuliahan"
            description={`Pengampu: ${user.name}`}
            icon={<BookOpenCheck className="h-4 w-4" />}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="dsn-unit">Fakultas / Unit</Label>
              <select
                id="dsn-unit"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                {units.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.shortName} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="dsn-course">Kode &amp; Nama Mata Kuliah</Label>
              <Input
                id="dsn-course"
                required
                minLength={4}
                maxLength={160}
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Contoh: PAI-305 · Kurikulum & Pembelajaran"
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="dsn-acc">Bentuk Dukungan Inklusif</Label>
                <select
                  id="dsn-acc"
                  value={accommodationType}
                  onChange={(e) => setAccommodationType(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  {ACCOMMODATION_PRESETS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="dsn-count">Jml Mahasiswa</Label>
                <Input
                  id="dsn-count"
                  type="number"
                  min={1}
                  max={100}
                  value={studentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  className="num mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="dsn-notes">Catatan Pelaksanaan &amp; Kebutuhan Lanjutan</Label>
              <Textarea
                id="dsn-notes"
                required
                minLength={8}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Uraikan penyesuaian materi, jadwal ujian, atau koordinasi dengan PLD."
                className="mt-1.5"
              />
            </div>

            <label
              htmlFor="dsn-pld-need"
              className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
            >
              <input
                id="dsn-pld-need"
                type="checkbox"
                checked={needsPldFacilitation}
                onChange={(e) => setNeedsPldFacilitation(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
              />
              <span>
                Ajukan fasilitasi tambahan PLD (alokasi JBI, relawan, atau konversi materi)
              </span>
            </label>

            {feedback && (
              <div
                role={feedback.type === "err" ? "alert" : "status"}
                className={
                  feedback.type === "err"
                    ? "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
                    : "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                }
              >
                {feedback.text}
              </div>
            )}

            <Button type="submit" variant="primary" disabled={busy}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Menyimpan..." : "Simpan Catatan Dukungan"}</span>
            </Button>
          </form>
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHeader
            title={`Riwayat Dukungan Pembelajaran (${records.length})`}
            description="Dokumentasi akomodasi perkuliahan untuk sinkronisasi layanan akademik dengan PLD."
            icon={<GraduationCap className="h-4 w-4" />}
          />

          {records.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
              Belum ada catatan dukungan pembelajaran yang direkam.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {records.map((rec) => (
                <li key={rec.id} className="space-y-1.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-sm font-semibold text-slate-950">
                      {rec.courseName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          rec.status === "MENUNGGU_FASILITASI_PLD"
                            ? "rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                            : rec.status === "SELESAI"
                            ? "rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                            : "rounded-sm bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        }
                      >
                        {rec.status === "MENUNGGU_FASILITASI_PLD"
                          ? "Menunggu Fasilitasi PLD"
                          : rec.status === "SELESAI"
                          ? "Selesai"
                          : "Aktif"}
                      </span>
                      <span className="num inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        <span>{rec.studentCount} mahasiswa</span>
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#047857]">
                    {rec.accommodationType}
                  </p>
                  <p className="max-w-prose text-xs text-slate-700">{rec.notes}</p>
                  {rec.pldResponse && (
                    <p className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                      <strong className="font-medium text-slate-900">Tanggapan PLD:</strong>{" "}
                      {rec.pldResponse}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    {rec.unitName} · {rec.lecturerName} · {formatDate(rec.createdAt)}
                  </p>
                  {canManageSupport && rec.status === "MENUNGGU_FASILITASI_PLD" && (
                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-2 sm:flex-row sm:items-center">
                      <Input
                        aria-label={`Catatan tanggapan PLD untuk ${rec.courseName}`}
                        value={pldReplyNotes[rec.id] ?? ""}
                        onChange={(e) =>
                          setPldReplyNotes((prev) => ({
                            ...prev,
                            [rec.id]: e.target.value,
                          }))
                        }
                        placeholder="Catatan alokasi sumber daya / jadwal PLD..."
                        className="h-8 flex-1 text-xs"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={fulfillBusyId === rec.id}
                        onClick={() => handleFulfillPld(rec, "AKTIF")}
                      >
                        <span>
                          {fulfillBusyId === rec.id ? "Memproses..." : "Tandai Difasilitasi"}
                        </span>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
