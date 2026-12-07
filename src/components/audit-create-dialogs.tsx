"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import {
  FACILITY_COMPONENT_LABELS,
  FACILITY_COMPONENT_ORDER,
  type FacilityComponentKey,
} from "@/lib/labels";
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

export function PhysicalAuditCreateDialog({
  buildings,
}: {
  buildings: { id: string; name: string; unitName: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? "");
  const [component, setComponent] = useState<FacilityComponentKey>("RAMP");
  const [score, setScore] = useState(75);
  const [finding, setFinding] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/audits/physical", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buildingId,
          component,
          score,
          finding,
          recommendation,
          evidenceRef: evidenceRef.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mencatat hasil audit fisik.");
        return;
      }
      setFinding("");
      setRecommendation("");
      setEvidenceRef("");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary" size="sm">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Catat Audit Fisik</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat Temuan Audit Fasilitas Fisik</DialogTitle>
          <DialogDescription>
            Pembaruan skor komponen otomatis memperbarui status kelayakan gedung terkait.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          <div>
            <Label htmlFor="pa-building">Gedung / Lokasi</Label>
            <select
              id="pa-building"
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.unitName} — {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="pa-comp">Komponen Fasilitas</Label>
              <select
                id="pa-comp"
                value={component}
                onChange={(e) => setComponent(e.target.value as FacilityComponentKey)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                {FACILITY_COMPONENT_ORDER.map((c) => (
                  <option key={c} value={c}>
                    {FACILITY_COMPONENT_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="pa-score">Skor Kelayakan (0–100)</Label>
              <Input
                id="pa-score"
                type="number"
                min={0}
                max={100}
                required
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="pa-finding">Temuan Lapangan</Label>
            <Textarea
              id="pa-finding"
              required
              minLength={5}
              value={finding}
              onChange={(e) => setFinding(e.target.value)}
              placeholder="Contoh: Kemiringan ramp sesuai standar namun tepian belum memiliki pembatas."
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="pa-rec">Rekomendasi Tindak Lanjut</Label>
            <Textarea
              id="pa-rec"
              required
              minLength={5}
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
              placeholder="Contoh: Pasang railing pengaman sisi kiri dan kanan ramp."
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="pa-ev">Referensi / Bukti Inspeksi Lapangan (Opsional)</Label>
            <Input
              id="pa-ev"
              value={evidenceRef}
              onChange={(e) => setEvidenceRef(e.target.value)}
              placeholder="Contoh: Foto-Inspeksi-FSH-2026.pdf atau nomor berita acara"
              className="mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Temuan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DigitalAuditCreateDialog({
  systems,
}: {
  systems: { id: string; name: string; unitName: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [systemId, setSystemId] = useState(systems[0]?.id ?? "");
  const [screenReader, setScreenReader] = useState(75);
  const [keyboard, setKeyboard] = useState(80);
  const [headingStructure, setHeadingStructure] = useState(78);
  const [altText, setAltText] = useState(70);
  const [colorContrast, setColorContrast] = useState(85);
  const [findings, setFindings] = useState("");
  const [updatedUrl, setUpdatedUrl] = useState("");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/audits/digital", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemId,
          screenReader,
          keyboard,
          headingStructure,
          altText,
          colorContrast,
          findings,
          updatedUrl: updatedUrl.trim() || undefined,
          evidenceRef: evidenceRef.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mencatat hasil audit digital.");
        return;
      }
      setFindings("");
      setUpdatedUrl("");
      setEvidenceRef("");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary" size="sm">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Catat Audit Digital</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat Temuan Audit Aksesibilitas Digital</DialogTitle>
          <DialogDescription>
            Skor keseluruhan dihitung otomatis dari rata-rata 5 kriteria WCAG 2.1.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          <div>
            <Label htmlFor="da-sys">Sistem / Portal Informasi</Label>
            <select
              id="da-sys"
              value={systemId}
              onChange={(e) => setSystemId(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
            >
              {systems.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.unitName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="da-sr">Screen Reader</Label>
              <Input
                id="da-sr"
                type="number"
                min={0}
                max={100}
                required
                value={screenReader}
                onChange={(e) => setScreenReader(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
            <div>
              <Label htmlFor="da-kb">Keyboard</Label>
              <Input
                id="da-kb"
                type="number"
                min={0}
                max={100}
                required
                value={keyboard}
                onChange={(e) => setKeyboard(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
            <div>
              <Label htmlFor="da-alt">Alt Text</Label>
              <Input
                id="da-alt"
                type="number"
                min={0}
                max={100}
                required
                value={altText}
                onChange={(e) => setAltText(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
            <div>
              <Label htmlFor="da-hd">Heading</Label>
              <Input
                id="da-hd"
                type="number"
                min={0}
                max={100}
                required
                value={headingStructure}
                onChange={(e) => setHeadingStructure(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
            <div>
              <Label htmlFor="da-cc">Kontras</Label>
              <Input
                id="da-cc"
                type="number"
                min={0}
                max={100}
                required
                value={colorContrast}
                onChange={(e) => setColorContrast(Number(e.target.value))}
                className="num mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="da-url">Perbarui Alamat Portal (Opsional)</Label>
            <Input
              id="da-url"
              type="url"
              value={updatedUrl}
              onChange={(e) => setUpdatedUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="da-findings">Catatan Temuan Teknis</Label>
            <Textarea
              id="da-findings"
              required
              minLength={5}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="Contoh: Tombol ikon pencarian belum memiliki aria-label dan urutan tab melompat."
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="da-ev">Referensi / Bukti Pengujian WCAG (Opsional)</Label>
            <Input
              id="da-ev"
              value={evidenceRef}
              onChange={(e) => setEvidenceRef(e.target.value)}
              placeholder="Contoh: Laporan-Axe-NVDA-2026.json atau tautan tangkapan layar"
              className="mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Temuan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
