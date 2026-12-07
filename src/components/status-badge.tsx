import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  OctagonAlert,
  Wrench,
} from "lucide-react";
import type { RiskLevel } from "@/lib/analytics/types";
import {
  COMPLAINT_STATUS_LABELS,
  URGENCY_LABELS,
  type ComplaintStatusKey,
  type UrgencyKey,
} from "@/lib/labels";
import { cn } from "@/lib/utils";

export function RiskBadge({ level }: { level: RiskLevel }) {
  if (level === "Tinggi") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-red-50 px-2 py-0.5 text-xs font-medium text-[#B91C1C] ring-1 ring-inset ring-red-600/20">
        <OctagonAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Tinggi</span>
      </span>
    );
  }
  if (level === "Sedang") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Sedang</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Rendah</span>
    </span>
  );
}

export function TicketStatusBadge({ status }: { status: ComplaintStatusKey }) {
  const label = COMPLAINT_STATUS_LABELS[status];
  if (status === "PROSES") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#92400E] ring-1 ring-inset ring-amber-600/20">
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "DITANGANI") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1E3A8A] ring-1 ring-inset ring-blue-700/20">
        <Wrench className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857] ring-1 ring-inset ring-emerald-600/20">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: UrgencyKey }) {
  const label = URGENCY_LABELS[urgency];
  if (urgency === "TINGGI") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C]">
        <OctagonAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (urgency === "SEDANG") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#92400E]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ToneBadge({
  label,
  tone,
  className,
}: {
  label: string;
  tone: "success" | "warning" | "danger";
  className?: string;
}) {
  const styles = {
    success: "bg-emerald-50 text-[#047857] ring-emerald-600/20",
    warning: "bg-amber-50 text-[#92400E] ring-amber-600/20",
    danger: "bg-red-50 text-[#B91C1C] ring-red-600/20",
  };
  const Icon =
    tone === "danger" ? OctagonAlert : tone === "warning" ? AlertTriangle : CheckCircle2;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        styles[tone],
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
