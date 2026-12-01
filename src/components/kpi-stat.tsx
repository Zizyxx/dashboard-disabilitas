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
}: KpiStatProps) {
  const DeltaIcon =
    deltaDirection === "up"
      ? TrendingUp
      : deltaDirection === "down"
      ? TrendingDown
      : Minus;

  const deltaStyle =
    sentiment === "positive"
      ? "text-[#15803D]"
      : sentiment === "negative"
      ? "text-[#DC2626]"
      : "text-slate-600";

  return (
    <article className="flex flex-col justify-between py-3 sm:px-4 first:sm:pl-0 last:sm:pr-0">
      <div className="flex items-center gap-1.5 text-slate-600">
        {icon && (
          <span className="shrink-0 text-slate-400" aria-hidden="true">
            {icon}
          </span>
        )}
        <h3 className="text-xs font-medium">{label}</h3>
      </div>

      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num font-heading text-2xl font-bold text-slate-950 sm:text-3xl">
          {value}
        </span>
        {unitSuffix && (
          <span className="num text-sm font-medium text-slate-500">
            {unitSuffix}
          </span>
        )}
      </div>

      <div className="mt-1.5 space-y-0.5">
        <p className={cn("flex items-center gap-1 text-xs", deltaStyle)}>
          <DeltaIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{deltaText}</span>
        </p>
        {sublabel && <p className="text-xs text-slate-500">{sublabel}</p>}
      </div>
    </article>
  );
}
