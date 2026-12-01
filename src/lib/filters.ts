import { DISABILITY_ORDER, type DisabilityKey } from "./labels";

export type PeriodOption = "3m" | "6m" | "12m" | "ytd";

export interface DashboardFilters {
  period: PeriodOption;
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  unit?: string;
  disability?: DisabilityKey;
  q?: string;
}

type RawParams = Record<string, string | string[] | undefined>;

function pickFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseFilters(
  raw: RawParams | URLSearchParams,
  now: Date = new Date()
): DashboardFilters {
  const getParam = (key: string): string | undefined => {
    if (raw instanceof URLSearchParams) {
      return raw.get(key) ?? undefined;
    }
    return pickFirst(raw[key]);
  };

  const rawPeriod = getParam("period");
  const period: PeriodOption =
    rawPeriod === "3m" || rawPeriod === "6m" || rawPeriod === "12m" || rawPeriod === "ytd"
      ? rawPeriod
      : "6m";

  const to = new Date(now);
  to.setHours(23, 59, 59, 999);

  let from: Date;
  let prevFrom: Date;
  let prevTo: Date;

  if (period === "ytd") {
    from = new Date(to.getFullYear(), 0, 1, 0, 0, 0, 0);
    const spanMs = to.getTime() - from.getTime();
    prevTo = new Date(from.getTime() - 1);
    prevFrom = new Date(prevTo.getTime() - spanMs);
  } else {
    const months = period === "3m" ? 3 : period === "12m" ? 12 : 6;
    from = new Date(to.getFullYear(), to.getMonth() - (months - 1), 1, 0, 0, 0, 0);
    prevTo = new Date(from.getTime() - 1);
    prevFrom = new Date(from.getFullYear(), from.getMonth() - months, 1, 0, 0, 0, 0);
  }

  const rawUnit = getParam("unit")?.trim();
  const unit = rawUnit && rawUnit !== "ALL" ? rawUnit : undefined;

  const rawDisability = getParam("disability")?.trim().toUpperCase();
  const disability =
    rawDisability && (DISABILITY_ORDER as string[]).includes(rawDisability)
      ? (rawDisability as DisabilityKey)
      : undefined;

  const rawQ = getParam("q")?.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 120);
  const q = rawQ && rawQ.length > 0 ? rawQ : undefined;

  return {
    period,
    from,
    to,
    prevFrom,
    prevTo,
    unit,
    disability,
    q,
  };
}

export function buildFilterQueryString(filters: {
  period?: string;
  unit?: string;
  disability?: string;
  q?: string;
}): string {
  const params = new URLSearchParams();
  if (filters.period && filters.period !== "6m") params.set("period", filters.period);
  if (filters.unit && filters.unit !== "ALL") params.set("unit", filters.unit);
  if (filters.disability && filters.disability !== "ALL") {
    params.set("disability", filters.disability);
  }
  if (filters.q && filters.q.trim()) params.set("q", filters.q.trim());
  const str = params.toString();
  return str ? `?${str}` : "";
}
