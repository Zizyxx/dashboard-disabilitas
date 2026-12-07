import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KpiStatProps {
  label: string;
  value: string;
  unitSuffix?: string;
  deltaText: string;
  deltaDirection: "up" | "down" | "flat";
  sentiment?: "positive" | "negative" | "neutral";
  icon?: React.ReactNode;
  sublabel?: string;
  featured?: boolean;
  progress?: {
    value: number;
    target: number;
    statusLabel: string;
  };
  className?: string;
}

export function KpiStat({
  label,
  value,
  unitSuffix,
  deltaText,
  deltaDirection,
  sentiment = "neutral",
  icon,
  sublabel,
  featured = false,
  progress,
  className,
}: KpiStatProps) {
  const DeltaIcon =
    deltaDirection === "up"
      ? TrendingUp
      : deltaDirection === "down"
      ? TrendingDown
      : Minus;

  const badgeStyle =
    sentiment === "positive"
      ? "bg-emerald-50 text-[#047857] ring-emerald-600/20"
      : sentiment === "negative"
      ? "bg-red-50 text-[#B91C1C] ring-red-600/20"
      : "bg-slate-100 text-slate-700 ring-slate-500/20";

  const clampedRatio = progress
    ? Math.max(0.02, Math.min(1, progress.value / 100))
    : 0;

  return (
    <article
      data-card="surface"
      className={cn(
        "flex min-w-0 flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 sm:p-5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="truncate text-xs font-medium text-slate-600">{label}</h3>
        {icon && (
          <span
            className="shrink-0 text-slate-500"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-1">
        <span
          className={cn(
            "num font-heading font-semibold tracking-tight text-slate-950",
            featured ? "text-3xl" : "text-2xl"
          )}
        >
          {value}
        </span>
        {unitSuffix && (
          <span className="num text-xs font-medium text-slate-600">
            {unitSuffix}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "num inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            badgeStyle
          )}
        >
          <DeltaIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{deltaText}</span>
        </span>
        {sublabel && <span className="text-[11px] text-slate-600">{sublabel}</span>}
      </div>

      {progress && (
        <div className="mt-3 border-t border-slate-100 pt-2.5">
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span>{progress.statusLabel}</span>
            <span className="num font-medium text-slate-800">
              {progress.value}% / target {progress.target}%
            </span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progress.value}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${label}: ${progress.value}% dari target ${progress.target}% (${progress.statusLabel})`}
          >
            <div
              className={cn(
                "h-full w-full origin-left rounded-full transition-transform duration-200 ease-out motion-reduce:transition-none",
                progress.value >= progress.target
                  ? "bg-[#1E3A8A]"
                  : progress.value >= 70
                  ? "bg-[#B45309]"
                  : "bg-[#DC2626]"
              )}
              style={{ transform: `scaleX(${clampedRatio})` }}
              aria-hidden="true"
            />
          </div>
        </div>
      )}
    </article>
  );
}
