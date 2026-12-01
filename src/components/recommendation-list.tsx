import { Info, Layers, Users } from "lucide-react";
import type { ExplainableRecommendation } from "@/lib/analytics/types";
import { RiskBadge } from "./status-badge";

export function RecommendationList({
  items,
  emptyMessage = "Belum ada rekomendasi perbaikan mendesak pada filter saat ini.",
}: {
  items: ExplainableRecommendation[];
  emptyMessage?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-600">{emptyMessage}</p>
    );
  }

  return (
    <ol className="divide-y divide-slate-200 border-y border-slate-200">
      {items.map((rec, idx) => (
        <li key={rec.id} className="py-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="num text-xs font-bold text-[#1E3A8A]">
                  #{idx + 1}
                </span>
                <h3 className="font-heading text-base font-bold text-slate-900">
                  {rec.title}
                </h3>
                <RiskBadge level={rec.priorityLevel} />
              </div>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                <span>{rec.unitName ?? "Lintas Unit"}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{rec.dimension}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="num font-medium text-slate-800">
                    {rec.affectedStudents} mahasiswa terdampak
                  </span>
                </span>
              </p>
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <span className="num font-heading text-sm font-bold text-slate-900">
                Prioritas {rec.priorityScore}/100
              </span>
            </div>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-800">
            {rec.action}
          </p>

          <details className="mt-3 text-xs text-slate-600">
            <summary className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#1E3A8A] hover:underline">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lihat dasar metrik ({rec.evidence.length})</span>
            </summary>
            <ul className="mt-2 space-y-1 border-l-2 border-slate-200 pl-3">
              {rec.evidence.map((ev, eIdx) => (
                <li key={eIdx}>
                  <span className="font-medium text-slate-800">{ev.metric}:</span>{" "}
                  <span className="num font-semibold text-[#DC2626]">{ev.value}</span>{" "}
                  <span className="text-slate-500">
                    (ambang {ev.threshold} · {ev.source})
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ol>
  );
}
