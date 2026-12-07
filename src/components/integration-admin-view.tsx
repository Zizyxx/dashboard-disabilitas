"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  ALL_ROLES,
  ROLE_HOME_PATH,
  ROLE_PERMISSIONS,
  ROLE_SHORT_LABELS,
} from "@/lib/auth/rbac";
import type {
  IntegrationConnectorItem,
  IntegrationRunLog,
} from "@/lib/data/portal-store";
import { formatDate } from "@/lib/format";
import { Button } from "./ui/button";
import { Panel, PanelHeader } from "./ui/panel";

export function IntegrationAdminView({
  initialConnectors,
  initialLogs,
}: {
  initialConnectors: IntegrationConnectorItem[];
  initialLogs: IntegrationRunLog[];
}) {
  const [connectors, setConnectors] =
    useState<IntegrationConnectorItem[]>(initialConnectors);
  const [logs, setLogs] = useState<IntegrationRunLog[]>(initialLogs);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function runIntegrationAction(
    action: "sync" | "authorize" | "approve",
    connectorId?: string
  ) {
    setFeedback(null);
    setSyncingId(connectorId ? `${action}:${connectorId}` : "ALL");
    try {
      const res = await fetch("/api/integration/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          connectorId ? { action, connectorId } : { action }
        ),
      });
      const json = await res.json();
      if (json.connectors) setConnectors(json.connectors);
      if (json.syncLogs) setLogs(json.syncLogs);
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? "Gagal menjalankan operasi integrasi.",
        });
        return;
      }
      const message =
        action === "authorize"
          ? "Otorisasi akses sumber data berhasil disetujui. Anda kini dapat menjalankan sinkronisasi."
          : action === "approve"
          ? "Dataset terverifikasi disetujui dan masuk ke perhitungan KPI layanan."
          : `Sinkronisasi ${
              connectorId ? "konektor terpilih" : "seluruh sumber data"
            } berhasil dijalankan.`;
      setFeedback({ type: "ok", text: message });
    } catch {
      setFeedback({
        type: "err",
        text: "Terjadi kesalahan koneksi saat menjalankan sinkronisasi.",
      });
    } finally {
      setSyncingId(null);
    }
  }

  return (
    <div className="space-y-6" data-sample="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-xl font-semibold text-slate-950">
            Integrasi Data &amp; Matriks Hak Akses (Tim IT / Admin)
          </h1>
          <p className="mt-1 text-[13px] text-slate-600">
            Kontrol otorisasi sumber data AIS, e-Semesta, dan Audit Unit serta inspeksi izin 6 peran pengguna.
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={syncingId !== null}
          onClick={() => runIntegrationAction("sync")}
        >
          <RefreshCw
            className={syncingId === "ALL" ? "h-3.5 w-3.5 animate-spin motion-reduce:animate-none" : "h-3.5 w-3.5"}
            aria-hidden="true"
          />
          <span>{syncingId === "ALL" ? "Menyinkronkan..." : "Sinkronisasi Semua Sumber"}</span>
        </Button>
      </div>

      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className={
            feedback.type === "err"
              ? "rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#B91C1C]"
              : "rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-[#047857]"
          }
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Status Konektor Eksternal */}
        <Panel className="lg:col-span-7">
          <PanelHeader
            title="Status Konektor &amp; Validasi Integrasi"
            description="Sesuai Sequence Diagram Integrasi Data: cek otorisasi, deteksi anomali, normalisasi, dan persetujuan dataset ke KPI."
            icon={<Database className="h-4 w-4" />}
          />

          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {connectors.map((c) => {
              const authorized = c.authStatus === "TEROTORISASI";
              const valid = c.validationStatus === "VALID";
              const approved = c.approvalStatus === "DISETUJUI";
              return (
                <li
                  key={c.id}
                  className="flex flex-col justify-between gap-3 p-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-sm font-semibold text-slate-950">
                        {c.name}
                      </h3>
                      <span
                        className={
                          authorized
                            ? "inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20"
                            : "inline-flex items-center gap-1 rounded-sm bg-red-50 px-2 py-0.5 text-[11px] font-medium text-[#B91C1C] ring-1 ring-inset ring-red-600/20"
                        }
                      >
                        {authorized ? "Terotorisasi" : "Belum Diotorisasi"}
                      </span>
                      <span
                        className={
                          valid
                            ? "inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                            : "inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                        }
                      >
                        {valid ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{valid ? "Tervalidasi" : "Perlu Tinjauan"}</span>
                      </span>
                      {c.anomalyCount > 0 && (
                        <span className="num inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20">
                          {c.anomalyCount} anomali
                        </span>
                      )}
                      <span
                        className={
                          approved
                            ? "inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#047857]"
                            : "inline-flex items-center gap-1 rounded-sm bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        }
                      >
                        {approved ? "Dataset Disetujui KPI" : "Menunggu Persetujuan"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {c.sourceSystem} · Pengelola: {c.owner}
                    </p>
                    <p className="text-xs text-slate-700">{c.notes}</p>
                    <p className="num text-[11px] text-slate-500">
                      {c.recordsSynced} rekaman · Sinkron terakhir {formatDate(c.lastSyncedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                    {!authorized && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={syncingId !== null}
                        onClick={() => runIntegrationAction("authorize", c.id)}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {syncingId === `authorize:${c.id}` ? "Mengotorisasi..." : "Otorisasi Akses"}
                        </span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={syncingId !== null}
                      onClick={() => runIntegrationAction("sync", c.id)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {syncingId === `sync:${c.id}` ? "Memproses..." : "Validasi Ulang"}
                      </span>
                    </Button>
                    {authorized && !approved && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={syncingId !== null}
                        onClick={() => runIntegrationAction("approve", c.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {syncingId === `approve:${c.id}` ? "Menyetujui..." : "Setujui Dataset"}
                        </span>
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        {/* Log Sinkronisasi */}
        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Riwayat Eksekusi Sinkronisasi"
            description="Jejak audit normalisasi & deduplikasi data."
            icon={<RefreshCw className="h-4 w-4" />}
          />

          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {logs.slice(0, 6).map((log) => (
              <li key={log.id} className="space-y-1 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{log.connectorName}</span>
                  <span
                    className={
                      log.status === "SUKSES"
                        ? "rounded-sm bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20"
                        : "rounded-sm bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20"
                    }
                  >
                    {log.status}
                  </span>
                </div>
                <p className="text-slate-700">{log.summary}</p>
                <p className="num text-[11px] text-slate-500">
                  Diproses: {log.processedRecords} · Ditolak: {log.rejectedRecords} · Oleh{" "}
                  {log.actor} · {formatDate(log.executedAt)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Tabel Matriks RBAC 6 Peran */}
      <Panel>
        <PanelHeader
          title="Matriks Hak Akses Pengguna (RBAC)"
          description="Pemetaan izin rute dan aksi per peran sesuai arsitektur keamanan sistem."
          icon={<ShieldCheck className="h-4 w-4" />}
        />

        <div
          role="region"
          aria-label="Tabel matriks hak akses enam peran pengguna"
          tabIndex={0}
          className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
        >
          <table className="min-w-full border-collapse text-left text-xs">
            <caption className="sr-only">
              Matriks hak akses enam peran pengguna Dashboard Layanan Inklusif
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-3.5 py-2.5">
                  Peran Pengguna
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Beranda Default
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Daftar Izin Aktif
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {ALL_ROLES.map((role) => (
                <tr key={role} className="hover:bg-slate-50">
                  <td className="px-3.5 py-3 font-semibold text-slate-950">
                    {ROLE_SHORT_LABELS[role]}
                    <span className="block text-[11px] font-normal text-slate-500">
                      {role}
                    </span>
                  </td>
                  <td className="num px-3.5 py-3 font-medium text-[#1E3A8A]">
                    {ROLE_HOME_PATH[role]}
                  </td>
                  <td className="px-3.5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {ROLE_PERMISSIONS[role].map((perm) => (
                        <span
                          key={perm}
                          className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
