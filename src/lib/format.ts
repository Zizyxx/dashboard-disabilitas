const numberFmt = new Intl.NumberFormat("id-ID");
const decimalFmt = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const monthYearFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
});
const monthShortFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
});

export function formatNumber(value: number): string {
  return numberFmt.format(Math.round(value));
}

export function formatDecimal(value: number): string {
  return decimalFmt.format(value);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

export function formatDays(days: number): string {
  if (days < 1) return "< 1 hari";
  if (Number.isInteger(days)) return `${days} hari`;
  return `${decimalFmt.format(days)} hari`;
}

export function formatDate(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return dateFmt.format(date);
}

export function formatMonthYear(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return monthYearFmt.format(date);
}

export function formatMonthShort(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return monthShortFmt.format(date);
}

export function formatAgeDays(createdAt: Date | string, now: Date = new Date()): number {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const diffMs = Math.max(0, now.getTime() - created.getTime());
  return Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
}
