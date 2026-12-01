import ExcelJS from "exceljs";
import { sanitizeSpreadsheetCell } from "../security";

export interface ExcelSheetInput {
  name: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

export async function toXlsxBuffer(
  sheets: ExcelSheetInput[],
  title?: string
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Dashboard Tata Kelola Layanan Inklusif - UIN Jakarta";
  workbook.created = new Date();
  if (title) workbook.title = title;

  for (const sheetDef of sheets) {
    const safeName = sheetDef.name.replace(/[\\/*?:[\]]/g, "").slice(0, 31) || "Data";
    const sheet = workbook.addWorksheet(safeName, {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    const headerRow = sheet.addRow(sheetDef.headers.map(sanitizeSpreadsheetCell));
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E3A8A" },
    };
    headerRow.alignment = { vertical: "middle", horizontal: "left" };
    headerRow.height = 24;

    for (const r of sheetDef.rows) {
      sheet.addRow(r.map((cell) => sanitizeSpreadsheetCell(cell)));
    }

    sheet.columns.forEach((col, idx) => {
      const headerLen = sheetDef.headers[idx]?.length ?? 12;
      let maxLen = headerLen;
      for (const r of sheetDef.rows) {
        const valLen = String(r[idx] ?? "").length;
        if (valLen > maxLen) maxLen = valLen;
      }
      col.width = Math.min(50, Math.max(12, maxLen + 4));
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
