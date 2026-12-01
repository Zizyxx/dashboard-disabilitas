import { describe, expect, it } from "vitest";
import {
  analyzeInclusiveData,
  classifyComplaint,
  computeRiskScores,
  computeTrends,
  detectUrgency,
  riskLevelFromScore,
} from "./index";
import { parseFilters } from "../filters";
import { toCsv } from "../export/csv";
import type { AnalyzePayload } from "./types";

describe("Analytics & Helpers", () => {
  it("mengklasifikasikan pengaduan digital dan urgensi tinggi", () => {
    const res = classifyComplaint("Menu AIS tidak terbaca screen reader saat ujian", 2);
    expect(res.category).toBe("DIGITAL");
    expect(res.urgency).toBe("TINGGI");
    expect(res.confidence).toBeGreaterThan(0.5);
    expect(res.matchedKeywords.length).toBeGreaterThan(0);
  });

  it("menaikkan urgensi secara otomatis ketika usia tiket > 7 hari", () => {
    const res = detectUrgency("Prosedur pengajuan pendampingan masih membingungkan", 10);
    expect(res.urgency).toBe("TINGGI");
    expect(res.reasons.some((r) => r.includes("10 hari"))).toBe(true);
  });

  it("menghitung skor risiko unit sesuai rumus bobot dan level ambang", () => {
    expect(riskLevelFromScore(45)).toBe("Tinggi");
    expect(riskLevelFromScore(35)).toBe("Sedang");
    expect(riskLevelFromScore(25)).toBe("Rendah");

    const payload: AnalyzePayload = {
      referenceDate: "2026-11-28T00:00:00Z",
      units: [
        {
          code: "FSH",
          name: "Fakultas Syariah dan Hukum",
          shortName: "FSH",
          type: "FAKULTAS",
          studentCount: 18,
          disabilityCounts: {
            TUNANETRA: 4,
            TUNARUNGU: 5,
            DAKSA: 5,
            NEURODIVERGEN: 3,
            LAINNYA: 1,
          },
        },
        {
          code: "PERPUS",
          name: "Perpustakaan Utama",
          shortName: "Perpustakaan",
          type: "UNIT_LAYANAN",
          studentCount: 0,
          disabilityCounts: {
            TUNANETRA: 0,
            TUNARUNGU: 0,
            DAKSA: 0,
            NEURODIVERGEN: 0,
            LAINNYA: 0,
          },
        },
      ],
      complaints: [
        {
          ticketCode: "PGD-1021",
          summary: "Menu AIS tidak terbaca screen reader",
          description: "Tidak bisa login saat KRS",
          category: "DIGITAL",
          urgency: "TINGGI",
          status: "PROSES",
          unitCode: "FSH",
          createdAt: "2026-11-14T00:00:00Z",
        },
      ],
      physicalAudits: [
        {
          unitCode: "FSH",
          building: "Gedung FSH",
          component: "TOILET",
          score: 55,
          finding: "Toilet aksesibel terkunci",
          auditedAt: "2026-11-01T00:00:00Z",
        },
        {
          unitCode: "PERPUS",
          building: "Gedung Perpustakaan",
          component: "RAMP",
          score: 92,
          finding: "Ramp layak",
          auditedAt: "2026-11-01T00:00:00Z",
        },
      ],
      digitalAudits: [
        {
          system: "Website FSH",
          category: "Informasi",
          unitCode: "FSH",
          screenReader: 58,
          keyboard: 65,
          headingStructure: 62,
          altText: 60,
          colorContrast: 70,
          overall: 62,
          findings: "PDF gambar tanpa teks alternatif",
          auditedAt: "2026-11-01T00:00:00Z",
        },
        {
          system: "Perpustakaan Digital",
          category: "Perpustakaan",
          unitCode: "PERPUS",
          screenReader: 88,
          keyboard: 86,
          headingStructure: 88,
          altText: 87,
          colorContrast: 91,
          overall: 88,
          findings: "Baik",
          auditedAt: "2026-11-01T00:00:00Z",
        },
      ],
      surveys: [
        {
          unitCode: "FSH",
          fisik: 68,
          digital: 66,
          petugas: 76,
          akademik: 74,
          overall: 71,
          submittedAt: "2026-11-10T00:00:00Z",
        },
        {
          unitCode: "PERPUS",
          fisik: 90,
          digital: 88,
          petugas: 92,
          akademik: 90,
          overall: 90,
          submittedAt: "2026-11-10T00:00:00Z",
        },
      ],
    };

    const risks = computeRiskScores(payload);
    expect(risks[0].unitCode).toBe("FSH");
    expect(risks[0].level).toBe("Tinggi");
    expect(risks[1].unitCode).toBe("PERPUS");
    expect(risks[1].level).toBe("Rendah");

    const full = analyzeInclusiveData(payload);
    expect(full.engine).toBe("builtin-ts");
    expect(full.recommendations.length).toBeGreaterThan(0);
  });

  it("menghitung tren kenaikan keluhan dua bulan terakhir", () => {
    const ref = new Date("2026-11-28T00:00:00Z");
    const complaints = [
      {
        ticketCode: "P1",
        summary: "A",
        description: "",
        category: "DIGITAL" as const,
        urgency: "SEDANG" as const,
        status: "SELESAI" as const,
        unitCode: "FST",
        createdAt: "2026-08-10T00:00:00Z",
      },
      {
        ticketCode: "P2",
        summary: "B",
        description: "",
        category: "DIGITAL" as const,
        urgency: "SEDANG" as const,
        status: "SELESAI" as const,
        unitCode: "FST",
        createdAt: "2026-09-10T00:00:00Z",
      },
      {
        ticketCode: "P3",
        summary: "C",
        description: "",
        category: "DIGITAL" as const,
        urgency: "TINGGI" as const,
        status: "PROSES" as const,
        unitCode: "FST",
        createdAt: "2026-10-10T00:00:00Z",
      },
      {
        ticketCode: "P4",
        summary: "D",
        description: "",
        category: "DIGITAL" as const,
        urgency: "TINGGI" as const,
        status: "PROSES" as const,
        unitCode: "FST",
        createdAt: "2026-11-10T00:00:00Z",
      },
      {
        ticketCode: "P5",
        summary: "E",
        description: "",
        category: "DIGITAL" as const,
        urgency: "TINGGI" as const,
        status: "PROSES" as const,
        unitCode: "FST",
        createdAt: "2026-11-12T00:00:00Z",
      },
    ];
    const trends = computeTrends(complaints, ref);
    const dig = trends.find((t) => t.category === "DIGITAL");
    expect(dig).toBeDefined();
    expect(dig?.previousTwoMonths).toBe(2);
    expect(dig?.recentTwoMonths).toBe(3);
    expect(dig?.changePct).toBe(50);
    expect(dig?.rising).toBe(true);
  });

  it("melakukan escape CSV RFC4180 + BOM dan parseFilters dengan benar", () => {
    const csv = toCsv(["ID", "Ringkasan"], [['PGD-1', 'Menu "AIS", tidak terbaca\nscreen reader']]);
    expect(csv.startsWith("\uFEFFID,Ringkasan\r\n")).toBe(true);
    expect(csv).toContain('"Menu ""AIS"", tidak terbaca\nscreen reader"');

    const f = parseFilters(
      { period: "12m", unit: "FSH", disability: "tunanetra", q: "screen" },
      new Date("2026-11-28T10:00:00Z")
    );
    expect(f.period).toBe("12m");
    expect(f.unit).toBe("FSH");
    expect(f.disability).toBe("TUNANETRA");
    expect(f.q).toBe("screen");
  });
});
