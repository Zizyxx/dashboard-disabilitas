import { sanitizeSpreadsheetCell } from "../security";

function escapeCsvCell(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value);
  const str = String(safe);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const bom = "\uFEFF";
  const headerLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return bom + [headerLine, ...bodyLines].join("\r\n");
}
