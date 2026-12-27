type CsvValue = string | number | null | undefined;

export interface CsvColumn<TRow> {
  header: string;
  value: (row: TRow) => CsvValue;
}

/** Cells that a spreadsheet would run as a formula are prefixed so they stay text. */
const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  const text = typeof value === "string" && FORMULA_START.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Rows as RFC 4180 CSV text with a header line. */
export function toCsv<TRow>(rows: readonly TRow[], columns: readonly CsvColumn<TRow>[]): string {
  const lines = [
    columns.map((column) => escapeCell(column.header)),
    ...rows.map((row) => columns.map((column) => escapeCell(column.value(row)))),
  ];
  return lines.map((cells) => cells.join(",")).join("\r\n");
}

/** Saves text as a file from the browser. The byte order mark makes Excel read UTF-8. */
export function downloadCsv(fileName: string, csv: string): void {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
