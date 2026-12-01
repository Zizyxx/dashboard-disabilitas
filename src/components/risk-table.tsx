import type { UnitRiskScore } from "@/lib/analytics/types";
import { formatDecimal } from "@/lib/format";
import { RiskBadge } from "./status-badge";

export function RiskTable({ risks }: { risks: UnitRiskScore[] }) {
  if (risks.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-600">
        Tidak ada unit yang sesuai dengan filter.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto border-y border-slate-200">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Skor risiko layanan inklusif per unit dan fakultas
        </caption>
        <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="py-2.5 pr-4">
              Unit
            </th>
            <th scope="col" className="px-3 py-2.5">
              Skor Risiko
            </th>
            <th scope="col" className="px-3 py-2.5">
              Level
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              Aktif
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              Fisik
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              Digital
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              Kepuasan
            </th>
            <th scope="col" className="py-2.5 pl-3">
              Faktor Dominan
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {risks.map((r) => {
            const barColor =
              r.level === "Tinggi"
                ? "bg-[#DC2626]"
                : r.level === "Sedang"
                ? "bg-[#D97706]"
                : "bg-[#15803D]";

            return (
              <tr key={r.unitCode} className="hover:bg-slate-50/70">
                <td className="py-2.5 pr-4">
                  <div className="font-semibold text-slate-900">{r.shortName}</div>
                  <div className="text-xs text-slate-500">{r.unitName}</div>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(100, Math.round(r.score))}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="num font-semibold text-slate-900">
                      {formatDecimal(r.score)}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <RiskBadge level={r.level} />
                </td>
                <td className="num px-3 py-2.5 text-right text-slate-800">
                  {r.rawMetrics.activeTickets}
                </td>
                <td className="num px-3 py-2.5 text-right text-slate-800">
                  {formatDecimal(r.rawMetrics.physicalAvg)}%
                </td>
                <td className="num px-3 py-2.5 text-right text-slate-800">
                  {formatDecimal(r.rawMetrics.digitalAvg)}
                </td>
                <td className="num px-3 py-2.5 text-right text-slate-800">
                  {formatDecimal(r.rawMetrics.satisfactionAvg)}
                </td>
                <td className="py-2.5 pl-3 text-xs text-slate-600">
                  {r.topDriver}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
