"use client";

import { useEffect, useId, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const ANIM_MS = 200;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => {
      setReduced(mq.matches || document.documentElement.classList.contains("reduce-motion"));
    };
    check();
    mq.addEventListener("change", check);
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      mq.removeEventListener("change", check);
      observer.disconnect();
    };
  }, []);

  return reduced;
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

function ChartTooltip({
  active,
  payload,
  label,
  unit = "",
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string | number;
  unit?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 shadow-[0_4px_16px_rgba(15,23,42,0.08)]">
      {label != null && (
        <p className="mb-1 text-xs font-medium text-slate-600">{String(label)}</p>
      )}
      <ul className="space-y-0.5">
        {payload.map((entry, idx) => (
          <li key={idx} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: entry.color ?? "#1E3A8A" }}
              aria-hidden="true"
            />
            <span className="text-slate-600">{entry.name}</span>
            <span className="num ml-auto pl-3 font-semibold text-slate-950">
              {entry.value}
              {unit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface TrendPoint {
  month: string;
  kepuasan: number;
  tepatWaktu: number;
  penyelesaian: number;
}

export function TrendLineChart({
  data,
  height = 250,
}: {
  data: TrendPoint[];
  height?: number;
}) {
  const reduced = usePrefersReducedMotion();

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-sm text-slate-600">
        Belum ada data tren pada rentang filter ini.
      </div>
    );
  }

  const curveType = data.length <= 5 ? "linear" : "monotone";

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          accessibilityLayer
          margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
        >
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            dy={6}
            minTickGap={14}
          />
          <YAxis
            domain={[40, 100]}
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="%"
            width={44}
          />
          <Tooltip
            content={<ChartTooltip unit="%" />}
            cursor={{ stroke: "#94A3B8", strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: "12px", paddingTop: "10px", color: "#334155" }}
          />
          <Line
            type={curveType}
            dataKey="kepuasan"
            name="Indeks Kepuasan"
            stroke="#1E3A8A"
            strokeWidth={2.5}
            dot={data.length <= 5 ? { r: 3, fill: "#1E3A8A" } : false}
            activeDot={{ r: 5, stroke: "#FFFFFF", strokeWidth: 2, fill: "#1E3A8A" }}
            isAnimationActive={!reduced}
            animationDuration={ANIM_MS}
          />
          <Line
            type={curveType}
            dataKey="tepatWaktu"
            name="Layanan Tepat Waktu"
            stroke="#0F766E"
            strokeWidth={2}
            dot={data.length <= 5 ? { r: 2.5, fill: "#0F766E" } : false}
            activeDot={{ r: 4, stroke: "#FFFFFF", strokeWidth: 2, fill: "#0F766E" }}
            isAnimationActive={!reduced}
            animationDuration={ANIM_MS}
          />
          <Line
            type={curveType}
            dataKey="penyelesaian"
            name="Penyelesaian Pengaduan"
            stroke="#64748B"
            strokeWidth={1.75}
            strokeDasharray="4 4"
            dot={false}
            activeDot={{ r: 4, stroke: "#FFFFFF", strokeWidth: 2, fill: "#64748B" }}
            isAnimationActive={!reduced}
            animationDuration={ANIM_MS}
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
      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-4 text-center text-sm text-slate-600">
        Tidak ada data untuk ditampilkan.
      </p>
    );
  }

  const barColors: Record<NonNullable<HorizontalBarItem["tone"]>, string> = {
    brand: "bg-[#1E3A8A]",
    success: "bg-[#047857]",
    warning: "bg-[#B45309]",
    danger: "bg-[#DC2626]",
  };

  return (
    <ul className="space-y-3" role="list">
      {items.map((item) => {
        const max = item.max ?? 100;
        const ratio = Math.max(0.02, Math.min(1, item.value / max));
        const pct = Math.round(ratio * 100);
        const tone =
          item.tone ??
          (max === 100
            ? item.value >= 80
              ? "success"
              : item.value >= 70
              ? "brand"
              : "danger"
            : "brand");
        const displayedValue = item.valueLabel ?? `${item.value}${max === 100 ? "%" : ""}`;

        return (
          <li key={item.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="truncate font-medium text-slate-800">{item.label}</span>
              <span className="num shrink-0 font-semibold text-slate-950">
                {displayedValue}
              </span>
            </div>
            <div
              className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${item.label}: ${displayedValue}`}
            >
              <div
                className={cn(
                  "h-full w-full origin-left rounded-full transition-transform duration-200 ease-out motion-reduce:transition-none",
                  barColors[tone]
                )}
                style={{ transform: `scaleX(${ratio})` }}
                aria-hidden="true"
              />
              {showThresholdLine && (
                <div
                  className="absolute bottom-0 top-0 w-0.5 bg-slate-500/75"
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

/* Modified Okabe-Ito + institutional civic palette — zero purple/indigo */
const DISABILITY_DONUT_COLORS = ["#1E3A8A", "#0F766E", "#0072B2", "#B45309", "#64748B"];

export interface DisabilityDonutItem {
  key: string;
  label: string;
  count: number;
  pct: number;
}

export function DisabilityDonutChart({
  data,
  total,
  height = 168,
}: {
  data: DisabilityDonutItem[];
  total: number;
  height?: number;
}) {
  const reduced = usePrefersReducedMotion();

  if (total === 0 || data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-sm text-slate-600">
        Belum ada data mahasiswa pada rentang filter ini.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
      <div
        className="relative shrink-0"
        style={{ width: 152, height: Math.min(height, 168) }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={46}
              outerRadius={68}
              paddingAngle={3}
              cornerRadius={5}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              isAnimationActive={!reduced}
              animationDuration={ANIM_MS}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry.key}
                  fill={DISABILITY_DONUT_COLORS[idx % DISABILITY_DONUT_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip unit=" mhs" />} />
          </PieChart>
        </ResponsiveContainer>
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
          aria-hidden="true"
        >
          <span className="num font-heading text-xl font-bold leading-none text-slate-950">
            {total}
          </span>
          <span className="mt-1 text-[11px] font-medium text-slate-600">
            mahasiswa
          </span>
        </div>
      </div>

      <ul className="min-w-0 w-full flex-1 space-y-2 text-xs" role="list">
        {data.map((item, idx) => (
          <li key={item.key} className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-2 text-slate-700">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    DISABILITY_DONUT_COLORS[idx % DISABILITY_DONUT_COLORS.length],
                }}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="num shrink-0 font-semibold text-slate-950">
              {item.count} ({item.pct}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface CategoryBarItem {
  key: string;
  label: string;
  count: number;
}

export function CategoryBarChart({
  data,
  height = 210,
}: {
  data: CategoryBarItem[];
  height?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const totalCount = data.reduce((sum, item) => sum + item.count, 0);

  if (data.length === 0 || totalCount === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-sm text-slate-600">
        Belum ada pengaduan pada rentang filter ini.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          accessibilityLayer
          barCategoryGap="24%"
          margin={{ top: 22, right: 6, left: 6, bottom: 4 }}
        >
          <XAxis
            dataKey="label"
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis hide domain={[0, "dataMax + 6"]} />
          <Tooltip
            content={<ChartTooltip unit=" aduan" />}
            cursor={{ fill: "rgba(30, 58, 138, 0.05)" }}
          />
          <Bar
            dataKey="count"
            name="Pengaduan"
            radius={[4, 4, 0, 0]}
            maxBarSize={38}
            isAnimationActive={!reduced}
            animationDuration={ANIM_MS}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.key}
                fill={idx === 0 ? "#1E3A8A" : idx === 1 ? "#0F766E" : "#94A3B8"}
              />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              fill="#0F172A"
              style={{
                fontSize: 12,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SingleAreaTrendChart({
  data,
  seriesName = "Indeks Kepuasan",
  unit = "/100",
  height = 230,
}: {
  data: { month: string; value: number }[];
  seriesName?: string;
  unit?: string;
  height?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const gid = useId().replace(/:/g, "");

  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-sm text-slate-600">
        Belum ada data tren pada rentang filter ini.
      </div>
    );
  }

  const curveType = data.length <= 5 ? "linear" : "monotone";

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          accessibilityLayer
          margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
        >
          <defs>
            <linearGradient id={`area-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#1E3A8A" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            dy={6}
            minTickGap={14}
          />
          <YAxis
            domain={[50, 100]}
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            content={<ChartTooltip unit={unit} />}
            cursor={{ stroke: "#94A3B8", strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Area
            type={curveType}
            dataKey="value"
            name={seriesName}
            stroke="#1E3A8A"
            strokeWidth={2.5}
            fill={`url(#area-${gid})`}
            dot={data.length <= 5 ? { r: 3, fill: "#1E3A8A" } : false}
            activeDot={{ r: 5, stroke: "#FFFFFF", strokeWidth: 2, fill: "#1E3A8A" }}
            isAnimationActive={!reduced}
            animationDuration={ANIM_MS}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
