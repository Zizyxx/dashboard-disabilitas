"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HandHelping,
  MessageSquareWarning,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCheck,
} from "lucide-react";
import type { ClassificationResult } from "@/lib/analytics/types";
import type { SessionUser } from "@/lib/auth/session";
import type {
  AssistanceRequestItem,
  AssistanceStatusKey,
  DisabilityProfileItem,
} from "@/lib/data/portal-store";
import { ASSISTANCE_STATUS_LABELS } from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import {
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINT_CATEGORY_ORDER,
  DISABILITY_LABELS,
  DISABILITY_ORDER,
  URGENCY_LABELS,
  type ComplaintCategoryKey,
  type DisabilityKey,
  type UrgencyKey,
} from "@/lib/labels";
import type { TicketRow, UnitOption } from "./complaint-dialogs";
import { TicketStatusBadge, UrgencyBadge } from "./status-badge";
import { Button } from "./ui/button";
import { Input, Label, Textarea } from "./ui/form-primitives";
import { Panel, PanelHeader } from "./ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

const ASSISTANCE_TYPE_PRESETS = [
  "Konversi Materi Kuliah ke Format Screen Reader",
  "Relawan Pendamping Ujian (UAS / UTS)",
  "Juru Bahasa Isyarat (BISINDO)",
  "Perpanjangan Waktu Ujian & Ruang Tenang",
  "Pendampingan Mobilitas / Kursi Roda",
];

function AssistanceBadge({ status }: { status: AssistanceStatusKey }) {
  const label = ASSISTANCE_STATUS_LABELS[status];
  if (status === "SELESAI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "MENUNGGU_SUMBER_DAYA" || status === "PERLU_KLARIFIKASI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "DIPROSES" || status === "DIVERIFIKASI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-500/20">
      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function StudentPortalView({
  user,
  units,
  initialTickets,
  initialAssistance,
  initialProfile,
  canSubmitAssistance,
  canSubmitSurvey,
}: {
  user: SessionUser;
  units: UnitOption[];
  initialTickets: TicketRow[];
  initialAssistance: AssistanceRequestItem[];
  initialProfile: DisabilityProfileItem | null;
  canSubmitAssistance: boolean;
  canSubmitSurvey: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("complaint");
  const [tickets, setTickets] = useState<TicketRow[]>(initialTickets);
  const [assistanceList, setAssistanceList] =
    useState<AssistanceRequestItem[]>(initialAssistance);

  // Profil Disabilitas & Preferensi Akses
  const [profile, setProfile] = useState<DisabilityProfileItem | null>(initialProfile);
  const [profDisType, setProfDisType] = useState<DisabilityKey>(
    initialProfile?.disabilityType ?? user.disabilityType ?? "TUNANETRA"
  );
  const [profPrefs, setProfPrefs] = useState(
    initialProfile?.accessPreferences ?? ""
  );
  const [profBusy, setProfBusy] = useState(false);
  const [profFeedback, setProfFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Form Pengaduan
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [unitCode, setUnitCode] = useState(user.unitCode || units[0]?.code || "FSH");
  const [disabilityType, setDisabilityType] = useState<string>(
    user.disabilityType ?? "NONE"
  );
  const [category, setCategory] = useState<ComplaintCategoryKey>("DIGITAL");
  const [urgency, setUrgency] = useState<UrgencyKey>("SEDANG");
  const [aiResult, setAiResult] = useState<ClassificationResult | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [complaintBusy, setComplaintBusy] = useState(false);
  const [complaintFeedback, setComplaintFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Form Pengajuan Bantuan
  const [assistUnit, setAssistUnit] = useState(user.unitCode || units[0]?.code || "FSH");
  const [assistDis, setAssistDis] = useState<DisabilityKey>(
    user.disabilityType ?? "TUNANETRA"
  );
  const [assistType, setAssistType] = useState(ASSISTANCE_TYPE_PRESETS[0]);
  const [scheduleNote, setScheduleNote] = useState("");
  const [assistDesc, setAssistDesc] = useState("");
  const [assistBusy, setAssistBusy] = useState(false);
  const [assistFeedback, setAssistFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Form Survei
  const [surveyUnit, setSurveyUnit] = useState(user.unitCode || units[0]?.code || "FSH");
  const [surveyDis, setSurveyDis] = useState<DisabilityKey>(
    user.disabilityType ?? "TUNANETRA"
  );
  const [scoreFisik, setScoreFisik] = useState(80);
  const [scoreDigital, setScoreDigital] = useState(75);
  const [scorePetugas, setScorePetugas] = useState(85);
  const [scoreAkademik, setScoreAkademik] = useState(80);
  const [surveyComment, setSurveyComment] = useState("");
  const [surveyBusy, setSurveyBusy] = useState(false);
  const [surveyFeedback, setSurveyFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Konfirmasi Tiket Sendiri & Klarifikasi Bantuan
  const [confirmBusyId, setConfirmBusyId] = useState<string | null>(null);
  const [confirmNote, setConfirmNote] = useState<Record<string, string>>({});
  const [clarifyInputs, setClarifyInputs] = useState<Record<string, string>>({});
  const [clarifyBusyId, setClarifyBusyId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleSubmitClarification(req: AssistanceRequestItem) {
    const reply = (clarifyInputs[req.id] ?? "").trim();
    if (reply.length < 5) {
      setStatusFeedback({
        type: "err",
        text: "Harap isi jawaban klarifikasi minimal 5 karakter sebelum mengirim.",
      });
      return;
    }
    setStatusFeedback(null);
    setClarifyBusyId(req.id);
    try {
      const res = await fetch(`/api/assistance/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clarify",
          clarificationReply: reply,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusFeedback({
          type: "err",
          text: json.error ?? "Gagal mengirim klarifikasi.",
        });
        return;
      }
      setClarifyInputs((prev) => ({ ...prev, [req.id]: "" }));
      setStatusFeedback({
        type: "ok",
        text: `Klarifikasi untuk ${req.requestCode} telah dikirim kembali ke Pengelola PLD.`,
      });
      await refreshMyAssistance();
      router.refresh();
    } catch {
      setStatusFeedback({
        type: "err",
        text: "Gagal terhubung ke server saat mengirim klarifikasi.",
      });
    } finally {
      setClarifyBusyId(null);
    }
  }

  async function refreshMyTickets() {
    const res = await fetch("/api/complaints");
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.tickets)) setTickets(json.tickets);
    }
  }

  async function refreshMyAssistance() {
    const res = await fetch("/api/assistance");
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.requests)) setAssistanceList(json.requests);
    }
  }

  async function handleAskAi() {
    if (summary.trim().length < 3 && description.trim().length < 5) {
      setComplaintFeedback({
        type: "err",
        text: "Isi ringkasan atau uraian kendala terlebih dahulu untuk meminta saran AI.",
      });
      return;
    }
    setComplaintFeedback(null);
    setClassifying(true);
    try {
      const res = await fetch("/api/complaints/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `${summary}. ${description}` }),
      });
      if (!res.ok) {
        setComplaintFeedback({
          type: "err",
          text: "Klasifikasi otomatis belum dapat dijalankan.",
        });
        return;
      }
      const json = (await res.json()) as ClassificationResult;
      setAiResult(json);
      setCategory(json.category);
      setUrgency(json.urgency);
    } catch {
      setComplaintFeedback({
        type: "err",
        text: "Terjadi kesalahan jaringan saat menghubungi modul klasifikasi.",
      });
    } finally {
      setClassifying(false);
    }
  }

  async function handleComplaintSubmit(e: React.FormEvent) {
    e.preventDefault();
    setComplaintFeedback(null);
    setComplaintBusy(true);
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
          channel: "Portal Mahasiswa",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setComplaintFeedback({
          type: "err",
          text: json.error ?? "Gagal mengirim pengaduan. Pastikan seluruh kolom terisi lengkap.",
        });
        return;
      }
      setSummary("");
      setDescription("");
      setAiResult(null);
      setComplaintFeedback({
        type: "ok",
        text: `Pengaduan berhasil direkam dengan nomor tiket ${json.ticket.ticketCode}. Anda dapat memantaunya di tab Status & Konfirmasi.`,
      });
      await refreshMyTickets();
      router.refresh();
    } catch {
      setComplaintFeedback({
        type: "err",
        text: "Koneksi gagal saat mengirim pengaduan.",
      });
    } finally {
      setComplaintBusy(false);
    }
  }

  async function handleAssistanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAssistFeedback(null);
    setAssistBusy(true);
    try {
      const res = await fetch("/api/assistance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitCode: assistUnit,
          disabilityType: assistDis,
          assistanceType: assistType,
          scheduleNote,
          description: assistDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAssistFeedback({
          type: "err",
          text: json.error ?? "Pengajuan bantuan belum valid.",
        });
        return;
      }
      setScheduleNote("");
      setAssistDesc("");
      setAssistFeedback({
        type: "ok",
        text: `Pengajuan bantuan dicatat dengan nomor ${json.request.requestCode}. Pengelola PLD akan memverifikasi profil & jadwal Anda.`,
      });
      await refreshMyAssistance();
      router.refresh();
    } catch {
      setAssistFeedback({
        type: "err",
        text: "Gagal terhubung ke server saat mengirim pengajuan.",
      });
    } finally {
      setAssistBusy(false);
    }
  }

  async function handleConfirmTicket(
    ticket: TicketRow,
    nextStatus: "SELESAI" | "PROSES"
  ) {
    setStatusFeedback(null);
    setConfirmBusyId(ticket.id);
    const defaultNote =
      nextStatus === "SELESAI"
        ? "Pelapor mengonfirmasi kendala telah tertangani dengan baik."
        : "Pelapor meminta peninjauan ulang karena kendala masih dirasakan di lapangan.";
    const note = (confirmNote[ticket.id] ?? "").trim() || defaultNote;

    try {
      const res = await fetch(`/api/complaints/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusFeedback({
          type: "err",
          text: json.error ?? "Gagal memperbarui konfirmasi tiket.",
        });
        return;
      }
      setStatusFeedback({
        type: "ok",
        text:
          nextStatus === "SELESAI"
            ? `Tiket ${ticket.ticketCode} telah ditutup berdasarkan konfirmasi Anda.`
            : `Tiket ${ticket.ticketCode} dikembalikan untuk tindak lanjut unit terkait.`,
      });
      await refreshMyTickets();
      router.refresh();
    } catch {
      setStatusFeedback({
        type: "err",
        text: "Gagal terhubung ke server saat mengonfirmasi tiket.",
      });
    } finally {
      setConfirmBusyId(null);
    }
  }

  async function handleSurveySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSurveyFeedback(null);
    setSurveyBusy(true);
    try {
      const res = await fetch("/api/satisfaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitCode: surveyUnit,
          disabilityType: surveyDis,
          fisik: scoreFisik,
          digital: scoreDigital,
          petugas: scorePetugas,
          akademik: scoreAkademik,
          comment: surveyComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSurveyFeedback({
          type: "err",
          text: json.error ?? "Gagal mengirim survei kepuasan.",
        });
        return;
      }
      setSurveyComment("");
      setSurveyFeedback({
        type: "ok",
        text: `Terima kasih. Masukan Anda (rata-rata ${json.survey.overall}/100) telah masuk ke evaluasi layanan kampus.`,
      });
      router.refresh();
    } catch {
      setSurveyFeedback({
        type: "err",
        text: "Terjadi gangguan jaringan saat mengirim survei.",
      });
    } finally {
      setSurveyBusy(false);
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfFeedback(null);
    setProfBusy(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disabilityType: profDisType,
          accessPreferences: profPrefs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfFeedback({
          type: "err",
          text: json.error ?? "Gagal memperbarui profil disabilitas.",
        });
        return;
      }
      setProfile(json.profile);
      setProfFeedback({
        type: "ok",
        text: "Profil kebutuhan akses berhasil diperbarui dan dikirim ke Pengelola PLD untuk verifikasi.",
      });
      router.refresh();
    } catch {
      setProfFeedback({
        type: "err",
        text: "Terjadi gangguan koneksi saat menyimpan profil.",
      });
    } finally {
      setProfBusy(false);
    }
  }

  return (
    <div className="space-y-6" data-sample="true">
      {/* Header Ringkas Portal Layanan Pengguna */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Portal Layanan Pengguna Disabilitas
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Selamat datang, <strong className="font-medium text-slate-900">{user.name}</strong> ·
            Sampaikan pengaduan, ajukan pendampingan, pantau progres tiket, dan isi survei layanan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="num rounded-sm bg-white px-2.5 py-1 font-medium text-slate-800 ring-1 ring-inset ring-slate-200">
            {tickets.length} pengaduan saya
          </span>
          {canSubmitAssistance && (
            <span className="num rounded-sm bg-white px-2.5 py-1 font-medium text-[#1E3A8A] ring-1 ring-inset ring-slate-200">
              {assistanceList.length} pengajuan bantuan
            </span>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList aria-label="Menu layanan portal pengguna disabilitas">
          <TabsTrigger value="complaint">
            <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sampaikan Pengaduan</span>
          </TabsTrigger>
          {canSubmitAssistance && (
            <TabsTrigger value="assistance">
              <HandHelping className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ajukan Bantuan / Pendampingan</span>
            </TabsTrigger>
          )}
          <TabsTrigger value="status">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Status &amp; Konfirmasi ({tickets.length})</span>
          </TabsTrigger>
          <TabsTrigger value="survey">
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Survei &amp; Panduan</span>
          </TabsTrigger>
          <TabsTrigger value="profile">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profil &amp; Preferensi</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1 — Sampaikan Pengaduan (Activity Diagram 2) */}
        <TabsContent value="complaint">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="lg:col-span-8">
              <PanelHeader
                title="Formulir Pengaduan atau Hambatan Layanan"
                description="Ceritakan kendala akses fisik, digital, akademik, atau komunikasi untuk ditindaklanjuti unit terkait."
                icon={<MessageSquareWarning className="h-4 w-4" />}
              />

              <form onSubmit={handleComplaintSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="portal-comp-summary">Ringkasan Kendala (Singkat &amp; Jelas)</Label>
                  <Input
                    id="portal-comp-summary"
                    required
                    minLength={5}
                    maxLength={200}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Contoh: Tombol unggah KRS tidak terbaca oleh screen reader NVDA"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="portal-comp-desc">Uraian Lokasi, Waktu, &amp; Dampak</Label>
                  <Textarea
                    id="portal-comp-desc"
                    required
                    minLength={10}
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan gedung, aplikasi, atau layanan yang terkendala agar petugas cepat menanganinya."
                    className="mt-1.5"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <span className="text-xs text-slate-600">
                    Butuh klasifikasi otomatis kategori &amp; urgensi sebelum mengirim?
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAskAi}
                    disabled={classifying}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                    <span>{classifying ? "Menganalisis..." : "Usulkan Kategori AI"}</span>
                  </Button>
                </div>

                {aiResult && (
                  <div
                    role="status"
                    className="rounded-md border border-blue-200 bg-blue-50/60 p-3 text-xs text-slate-800"
                  >
                    <p className="font-semibold text-[#1E3A8A]">
                      Usulan AI: {COMPLAINT_CATEGORY_LABELS[aiResult.category]} · Urgensi{" "}
                      {URGENCY_LABELS[aiResult.urgency]} (keyakinan{" "}
                      <span className="num">{Math.round(aiResult.confidence * 100)}%</span>)
                    </p>
                    <p className="mt-1 text-slate-600">
                      Kata kunci terdeteksi:{" "}
                      {aiResult.matchedKeywords.join(", ") || "analisis konteks umum"}.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="portal-comp-unit">Unit / Fakultas Terkait</Label>
                    <select
                      id="portal-comp-unit"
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
                    <Label htmlFor="portal-comp-dis">Ragam Disabilitas Terkait</Label>
                    <select
                      id="portal-comp-dis"
                      value={disabilityType}
                      onChange={(e) => setDisabilityType(e.target.value)}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      <option value="NONE">Umum / Tidak disebutkan</option>
                      {DISABILITY_ORDER.map((d) => (
                        <option key={d} value={d}>
                          {DISABILITY_LABELS[d]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="portal-comp-cat">Kategori Masalah</Label>
                    <select
                      id="portal-comp-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ComplaintCategoryKey)}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      {COMPLAINT_CATEGORY_ORDER.map((c) => (
                        <option key={c} value={c}>
                          {COMPLAINT_CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="portal-comp-urg">Tingkat Urgensi</Label>
                    <select
                      id="portal-comp-urg"
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as UrgencyKey)}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      {(["TINGGI", "SEDANG", "RENDAH"] as UrgencyKey[]).map((u) => (
                        <option key={u} value={u}>
                          {URGENCY_LABELS[u]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {complaintFeedback && (
                  <div
                    role={complaintFeedback.type === "err" ? "alert" : "status"}
                    className={
                      complaintFeedback.type === "err"
                        ? "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
                        : "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                    }
                  >
                    {complaintFeedback.text}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button type="submit" variant="primary" disabled={complaintBusy}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{complaintBusy ? "Mengirim..." : "Kirim Pengaduan"}</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("status")}
                    className="cursor-pointer text-xs font-medium text-[#1E3A8A] hover:underline"
                  >
                    Lihat tiket pengaduan saya →
                  </button>
                </div>
              </form>
            </Panel>

            <Panel className="lg:col-span-4">
              <PanelHeader
                title="Alur Penanganan Tiket"
                description="Ringkasan tahapan setelah pengaduan dikirim."
                icon={<ClipboardCheck className="h-4 w-4" />}
              />
              <ol className="space-y-3 text-xs text-slate-700">
                <li className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
                  <p className="font-semibold text-slate-900">1. Validasi &amp; Nomor Tiket</p>
                  <p className="mt-1">
                    Sistem memverifikasi kelengkapan isian dan menerbitkan kode tiket unik (mis. PGD-xxxx).
                  </p>
                </li>
                <li className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
                  <p className="font-semibold text-slate-900">2. Usulan AI &amp; Verifikasi Petugas</p>
                  <p className="mt-1">
                    Modul AI mengusulkan kategori/urgensi; pengelola layanan meninjau dan meneruskan ke unit terkait.
                  </p>
                </li>
                <li className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
                  <p className="font-semibold text-slate-900">3. Tindak Lanjut &amp; Konfirmasi Anda</p>
                  <p className="mt-1">
                    Setelah unit menandai <em>Ditangani</em>, Anda dapat mengonfirmasi selesai atau meminta perbaikan ulang.
                  </p>
                </li>
              </ol>
            </Panel>
          </div>
        </TabsContent>

        {/* Tab 2 — Ajukan Bantuan / Pendampingan (Activity Diagram 1) */}
        {canSubmitAssistance && (
          <TabsContent value="assistance">
            <Panel>
              <PanelHeader
                title="Ajukan Bantuan atau Pendampingan Layanan"
                description="Permohonan relawan pendamping, konversi materi kuliah, juru bahasa isyarat, atau akomodasi ujian."
                icon={<HandHelping className="h-4 w-4" />}
              />

              <form onSubmit={handleAssistanceSubmit} className="max-w-3xl space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="assist-type">Jenis Bantuan / Pendampingan</Label>
                    <select
                      id="assist-type"
                      value={assistType}
                      onChange={(e) => setAssistType(e.target.value)}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      {ASSISTANCE_TYPE_PRESETS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="assist-unit">Fakultas / Unit Layanan Tujuan</Label>
                    <select
                      id="assist-unit"
                      value={assistUnit}
                      onChange={(e) => setAssistUnit(e.target.value)}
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
                    <Label htmlFor="assist-dis">Kebutuhan Ragam Disabilitas</Label>
                    <select
                      id="assist-dis"
                      value={assistDis}
                      onChange={(e) => setAssistDis(e.target.value as DisabilityKey)}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      {DISABILITY_ORDER.map((d) => (
                        <option key={d} value={d}>
                          {DISABILITY_LABELS[d]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="assist-schedule">Jadwal &amp; Lokasi Pelaksanaan</Label>
                    <Input
                      id="assist-schedule"
                      required
                      minLength={4}
                      maxLength={200}
                      value={scheduleNote}
                      onChange={(e) => setScheduleNote(e.target.value)}
                      placeholder="Contoh: Senin 14 Des 09.00 WIB, Ruang 302 FSH"
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="assist-desc">Rincian Kebutuhan &amp; Dukungan</Label>
                  <Textarea
                    id="assist-desc"
                    required
                    minLength={10}
                    maxLength={1500}
                    value={assistDesc}
                    onChange={(e) => setAssistDesc(e.target.value)}
                    placeholder="Sebutkan format materi, alat bantu, atau catatan khusus bagi relawan/petugas."
                    className="mt-1.5"
                  />
                </div>

                {assistFeedback && (
                  <div
                    role={assistFeedback.type === "err" ? "alert" : "status"}
                    className={
                      assistFeedback.type === "err"
                        ? "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
                        : "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                    }
                  >
                    {assistFeedback.text}
                  </div>
                )}

                <Button type="submit" variant="primary" disabled={assistBusy}>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{assistBusy ? "Mengirim..." : "Kirim Pengajuan Bantuan"}</span>
                </Button>
              </form>
            </Panel>
          </TabsContent>
        )}

        {/* Tab 3 — Status & Konfirmasi Penyelesaian */}
        <TabsContent value="status" className="space-y-6">
          {statusFeedback && (
            <div
              role={statusFeedback.type === "err" ? "alert" : "status"}
              className={
                statusFeedback.type === "err"
                  ? "rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#B91C1C]"
                  : "rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-[#047857]"
              }
            >
              {statusFeedback.text}
            </div>
          )}

          <Panel>
            <PanelHeader
              title="Tiket Pengaduan Saya"
              description="Pantau progres tindak lanjut unit dan konfirmasikan apakah kendala sudah tertangani."
              icon={<MessageSquareWarning className="h-4 w-4" />}
              actions={
                <Button type="button" variant="outline" size="sm" onClick={refreshMyTickets}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Muat Ulang</span>
                </Button>
              }
            />

            {tickets.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                Belum ada pengaduan yang Anda kirimkan.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {tickets.map((t) => (
                  <li key={t.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num font-semibold text-[#1E3A8A]">
                            {t.ticketCode}
                          </span>
                          <span className="rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {t.categoryLabel}
                          </span>
                          <TicketStatusBadge status={t.status} />
                          <UrgencyBadge urgency={t.urgency} />
                        </div>
                        <h3 className="font-heading text-sm font-semibold text-slate-950">
                          {t.summary}
                        </h3>
                        <p className="max-w-prose text-xs text-slate-600">{t.description}</p>
                        <p className="num text-[11px] text-slate-500">
                          Unit: {t.unitName} · Dikirim {formatDate(t.createdAt)} · Usia {t.ageDays} hari
                        </p>
                      </div>
                    </div>

                    {t.updates[0] && (
                      <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                        <p className="font-semibold text-slate-900">
                          Catatan Terakhir ({t.updates[0].actor}):
                        </p>
                        <p className="mt-0.5">{t.updates[0].note}</p>
                      </div>
                    )}

                    {t.status !== "SELESAI" && (
                      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                        <Input
                          aria-label={`Catatan konfirmasi untuk tiket ${t.ticketCode}`}
                          value={confirmNote[t.id] ?? ""}
                          onChange={(e) =>
                            setConfirmNote((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder="Catatan opsional hasil konfirmasi lapangan..."
                          className="h-8 flex-1 text-xs"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={confirmBusyId === t.id}
                            onClick={() => handleConfirmTicket(t, "SELESAI")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sudah Tertangani</span>
                          </Button>
                          {t.status === "DITANGANI" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={confirmBusyId === t.id}
                              onClick={() => handleConfirmTicket(t, "PROSES")}
                            >
                              <span>Minta Tinjau Ulang</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {canSubmitAssistance && (
            <Panel>
              <PanelHeader
                title="Pengajuan Bantuan & Pendampingan Saya"
                description="Status verifikasi profil, alokasi petugas/relawan, dan catatan ketersediaan sumber daya."
                icon={<HandHelping className="h-4 w-4" />}
              />

              {assistanceList.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 py-8 text-center text-sm text-slate-600">
                  Belum ada pengajuan bantuan pendampingan.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                  {assistanceList.map((req) => (
                    <li key={req.id} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num font-semibold text-[#1E3A8A]">
                            {req.requestCode}
                          </span>
                          <span className="font-heading text-sm font-semibold text-slate-950">
                            {req.assistanceType}
                          </span>
                        </div>
                        <AssistanceBadge status={req.status} />
                      </div>
                      <p className="text-xs text-slate-700">{req.description}</p>
                      <p className="text-xs text-slate-600">
                        <strong className="font-medium text-slate-800">Jadwal:</strong>{" "}
                        {req.scheduleNote} · <strong className="font-medium text-slate-800">Penanggung jawab:</strong>{" "}
                        {req.assignedUnit}
                      </p>
                      <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <strong className="font-medium text-slate-900">Catatan Pengelola:</strong>{" "}
                        {req.staffNote}
                      </p>

                      {req.status === "PERLU_KLARIFIKASI" && (
                        <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50/70 p-3">
                          <p className="text-xs font-semibold text-[#92400E]">
                            Permintaan Klarifikasi Pengelola:
                          </p>
                          <p className="text-xs text-amber-950">
                            {req.clarificationRequest ?? req.staffNote}
                          </p>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              aria-label={`Jawaban klarifikasi untuk ${req.requestCode}`}
                              value={clarifyInputs[req.id] ?? ""}
                              onChange={(e) =>
                                setClarifyInputs((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              placeholder="Lengkapi dokumen/jadwal/informasi tambahan..."
                              className="h-8 flex-1 text-xs"
                            />
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={clarifyBusyId === req.id}
                              onClick={() => handleSubmitClarification(req)}
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {clarifyBusyId === req.id ? "Mengirim..." : "Kirim Klarifikasi"}
                              </span>
                            </Button>
                          </div>
                        </div>
                      )}

                      {req.status === "SELESAI" && canSubmitSurvey && (
                        <div className="flex items-center justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setActiveTab("survey")}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Bantuan Diterima · Isi Survei</span>
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </TabsContent>

        {/* Tab 4 — Survei Kepuasan & Panduan Layanan */}
        <TabsContent value="survey">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {canSubmitSurvey && (
              <Panel className="lg:col-span-7">
                <PanelHeader
                  title="Isi Survei Kepuasan Layanan Inklusif"
                  description="Periode aktif: Evaluasi Semester Berjalan 2026 · Penilaian membantu perbaikan fasilitas, portal digital, petugas, dan akademik."
                  icon={<ThumbsUp className="h-4 w-4" />}
                />

                <form onSubmit={handleSurveySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="srv-unit">Unit / Fakultas yang Dinilai</Label>
                      <select
                        id="srv-unit"
                        value={surveyUnit}
                        onChange={(e) => setSurveyUnit(e.target.value)}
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
                      <Label htmlFor="srv-dis">Ragam Disabilitas</Label>
                      <select
                        id="srv-dis"
                        value={surveyDis}
                        onChange={(e) => setSurveyDis(e.target.value as DisabilityKey)}
                        className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                      >
                        {DISABILITY_ORDER.map((d) => (
                          <option key={d} value={d}>
                            {DISABILITY_LABELS[d]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="srv-fisik">Fasilitas Fisik (20–100)</Label>
                      <Input
                        id="srv-fisik"
                        type="number"
                        min={20}
                        max={100}
                        value={scoreFisik}
                        onChange={(e) => setScoreFisik(Number(e.target.value))}
                        className="num mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="srv-digital">Layanan Digital (20–100)</Label>
                      <Input
                        id="srv-digital"
                        type="number"
                        min={20}
                        max={100}
                        value={scoreDigital}
                        onChange={(e) => setScoreDigital(Number(e.target.value))}
                        className="num mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="srv-petugas">Respons Petugas (20–100)</Label>
                      <Input
                        id="srv-petugas"
                        type="number"
                        min={20}
                        max={100}
                        value={scorePetugas}
                        onChange={(e) => setScorePetugas(Number(e.target.value))}
                        className="num mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="srv-akademik">Dukungan Akademik (20–100)</Label>
                      <Input
                        id="srv-akademik"
                        type="number"
                        min={20}
                        max={100}
                        value={scoreAkademik}
                        onChange={(e) => setScoreAkademik(Number(e.target.value))}
                        className="num mt-1.5"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="srv-comment">Saran &amp; Umpan Balik Kualitatif (Opsional)</Label>
                    <Textarea
                      id="srv-comment"
                      maxLength={600}
                      value={surveyComment}
                      onChange={(e) => setSurveyComment(e.target.value)}
                      placeholder="Tuliskan hal yang sudah baik atau yang masih perlu dibenahi."
                      className="mt-1.5"
                    />
                  </div>

                  {surveyFeedback && (
                    <div
                      role={surveyFeedback.type === "err" ? "alert" : "status"}
                      className={
                        surveyFeedback.type === "err"
                          ? "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
                          : "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                      }
                    >
                      {surveyFeedback.text}
                    </div>
                  )}

                  <Button type="submit" variant="primary" disabled={surveyBusy}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{surveyBusy ? "Mengirim..." : "Kirim Survei Kepuasan"}</span>
                  </Button>
                </form>
              </Panel>
            )}

            <Panel className={canSubmitSurvey ? "lg:col-span-5" : "lg:col-span-12"}>
              <PanelHeader
                title="Panduan Layanan Aksesibel UIN Jakarta"
                description="Standar layanan Pusat Layanan Disabilitas (PLD) dan hak akomodasi layak."
                icon={<BookOpen className="h-4 w-4" />}
              />
              <div className="space-y-3 text-xs leading-relaxed text-slate-700">
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="font-semibold text-slate-950">Standar Waktu Respons (SLA)</p>
                  <p className="mt-1">
                    Respons awal pengaduan ditargetkan maksimal <strong className="num">2 hari kerja</strong>, akses materi kuliah digital <strong className="num">3 hari</strong>, dan pendampingan akademik <strong className="num">5 hari</strong>.
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="font-semibold text-slate-950">Akomodasi Perkuliahan &amp; Ujian</p>
                  <p className="mt-1">
                    Mahasiswa berhak mengajukan relawan pembaca/pencatat, juru bahasa isyarat, perpanjangan waktu ujian hingga 25%, ruang ujian tenang, serta bahan ajar ramah pembaca layar.
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="font-semibold text-slate-950">Perlindungan Privasi</p>
                  <p className="mt-1">
                    Identitas pelapor dan profil disabilitas hanya diakses oleh petugas berwenang PLD/Unit terkait; laporan monitoring menggunakan NIM pseudonim.
                  </p>
                </div>
              </div>
            </Panel>
          </div>
        </TabsContent>

        {/* Tab 5 — Profil Disabilitas & Preferensi Akses */}
        <TabsContent value="profile">
          <Panel>
            <PanelHeader
              title="Profil Disabilitas &amp; Preferensi Aksesibilitas"
              description="Sesuai ProfilDisabilitas.perbaruiProfil(): perbarui ragam kebutuhan dan preferensi alat bantu Anda."
              icon={<UserCheck className="h-4 w-4" />}
              actions={
                profile && (
                  <span
                    className={
                      profile.verificationStatus === "TERVERIFIKASI"
                        ? "inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-1 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                        : "inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-1 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                    }
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {profile.verificationStatus === "TERVERIFIKASI"
                        ? "Terverifikasi PLD"
                        : "Menunggu Verifikasi"}
                    </span>
                  </span>
                )
              }
            />

            <form onSubmit={handleProfileSubmit} className="max-w-2xl space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prof-name">Nama / Identitas</Label>
                  <Input
                    id="prof-name"
                    disabled
                    value={user.name}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="prof-unit">Fakultas / Unit</Label>
                  <Input
                    id="prof-unit"
                    disabled
                    value={user.unitLabel}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="prof-dis">Ragam Disabilitas</Label>
                <select
                  id="prof-dis"
                  value={profDisType}
                  onChange={(e) => setProfDisType(e.target.value as DisabilityKey)}
                  className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  {DISABILITY_ORDER.map((d) => (
                    <option key={d} value={d}>
                      {DISABILITY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="prof-prefs">Preferensi Aksesibilitas &amp; Akomodasi</Label>
                <Textarea
                  id="prof-prefs"
                  required
                  minLength={5}
                  maxLength={500}
                  value={profPrefs}
                  onChange={(e) => setProfPrefs(e.target.value)}
                  placeholder="Contoh: Pembaca layar NVDA, dokumen DOCX/PDF berteks, ruang ujian dengan pencahayaan nyaman."
                  className="mt-1.5"
                />
              </div>

              {profFeedback && (
                <div
                  role={profFeedback.type === "err" ? "alert" : "status"}
                  className={
                    profFeedback.type === "err"
                      ? "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#B91C1C]"
                      : "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#047857]"
                  }
                >
                  {profFeedback.text}
                </div>
              )}

              <Button type="submit" variant="primary" disabled={profBusy}>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{profBusy ? "Menyimpan..." : "Simpan &amp; Ajukan Verifikasi"}</span>
              </Button>
            </form>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
