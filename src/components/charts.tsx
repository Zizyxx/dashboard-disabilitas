"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export interface TrendPoint {
  month: string;
  kepuasan: number;
  tepatWaktu: number;
  penyelesaian: number;
}

export function TrendLineChart({
  data,
  height = 260,
}: {
  data: TrendPoint[];
  height?: number;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-300 text-sm text-slate-600">
        Belum ada data tren pada rentang filter ini.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="month"
            tick={{ fill: "#334155", fontSize: 12 }}
            axisLine={{ stroke: "#CBD5E1" }}
          />
          <YAxis
            domain={[40, 100]}
            tick={{ fill: "#334155", fontSize: 12 }}
            axisLine={{ stroke: "#CBD5E1" }}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#0F172A",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="monotone"
            dataKey="kepuasan"
            name="Indeks Kepuasan"
            stroke="#15803D"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="tepatWaktu"
            name="Layanan Tepat Waktu"
            stroke="#1E3A8A"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="penyelesaian"
            name="Penyelesaian Pengaduan"
            stroke="#D97706"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface HorizontalBarItem {
  label: string;
  value: number;
  max?: number;
  valueLabel?: string;
  tone?: "brand" | "success" | "warning" | "danger";
  sublabel?: string;
}

export function HorizontalBarList({
  items,
  showThresholdLine = false,
  threshold = 70,
}: {
  items: HorizontalBarItem[];
  showThresholdLine?: boolean;
  threshold?: number;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">
        Tidak ada data untuk ditampilkan.
      </p>
    );
  }

  const barColors: Record<NonNullable<HorizontalBarItem["tone"]>, string> = {
    brand: "bg-[#1E3A8A]",
    success: "bg-[#15803D]",
    warning: "bg-[#D97706]",
    danger: "bg-[#DC2626]",
  };

  return (
    <ul className="space-y-3" role="list">
      {items.map((item) => {
        const max = item.max ?? 100;
        const pct = Math.max(2, Math.min(100, Math.round((item.value / max) * 100)));
        const tone =
          item.tone ??
          (max === 100
            ? item.value >= 80
              ? "success"
              : item.value >= 70
              ? "brand"
              : "danger"
            : "brand");

        return (
          <li key={item.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-slate-900">{item.label}</span>
              <span className="num shrink-0 font-semibold text-slate-900">
                {item.valueLabel ?? `${item.value}${max === 100 ? "%" : ""}`}
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn("h-full rounded-full transition-all", barColors[tone])}
                style={{ width: `${pct}%` }}
                aria-hidden="true"
              />
              {showThresholdLine && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-500/70"
                  style={{ left: `${threshold}%` }}
                  title={`Ambang standar ${threshold}%`}
                  aria-hidden="true"
                />
              )}
            </div>
            {item.sublabel && (
              <p className="text-xs text-slate-600">{item.sublabel}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
