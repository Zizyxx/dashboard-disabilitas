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
      <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#991B1B]">
        <OctagonAlert className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
        <span>Tinggi</span>
      </span>
    );
  }
  if (level === "Sedang") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#92400E]">
        <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
        <span>Sedang</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#14532D]">
      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
      <span>Rendah</span>
    </span>
  );
}

export function TicketStatusBadge({ status }: { status: ComplaintStatusKey }) {
  const label = COMPLAINT_STATUS_LABELS[status];
  if (status === "PROSES") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#92400E]">
        <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "DITANGANI") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#1E3A8A]">
        <Wrench className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#14532D]">
      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: UrgencyKey }) {
  const label = URGENCY_LABELS[urgency];
  if (urgency === "TINGGI") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
        <OctagonAlert className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (urgency === "SEDANG") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#92400E]">
        <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
      <CheckCircle2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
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
    success: "text-[#14532D]",
    warning: "text-[#92400E]",
    danger: "text-[#991B1B]",
  };
  const Icon =
    tone === "danger" ? OctagonAlert : tone === "warning" ? AlertTriangle : CheckCircle2;
  const iconColor =
    tone === "danger"
      ? "text-[#DC2626]"
      : tone === "warning"
      ? "text-[#D97706]"
      : "text-[#15803D]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold",
        styles[tone],
        className
      )}
    >
      <Icon className={cn("h-3.5 w-3.5", iconColor)} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
