import { describe, expect, it } from "vitest";

import { toCsv, type CsvColumn } from "./csv";

interface Row {
  name: string | null | undefined;
  amount: number | null | undefined;
}

const COLUMNS: CsvColumn<Row>[] = [
  { header: "Name", value: (row) => row.name },
  { header: "Amount", value: (row) => row.amount },
];

/** The single data cell of a one-column, one-row export. */
function cell(value: string | number | null | undefined): string {
  const csv = toCsv([value], [{ header: "H", value: (row) => row }]);
  return csv.slice("H\r\n".length);
}

describe("toCsv", () => {
  it("writes a header line and one line per row, separated by CRLF", () => {
    const csv = toCsv(
      [
        { name: "Crown", amount: 120 },
        { name: "Bridge", amount: 150.5 },
      ],
      COLUMNS
    );

    expect(csv).toBe("Name,Amount\r\nCrown,120\r\nBridge,150.5");
  });

  it("writes only the header when there are no rows", () => {
    expect(toCsv([], COLUMNS)).toBe("Name,Amount");
  });

  it("leaves plain text and numbers unquoted", () => {
    expect(cell("Smile Dental Clinic")).toBe("Smile Dental Clinic");
    expect(cell(0)).toBe("0");
    expect(cell(12.5)).toBe("12.5");
  });

  it("writes null and undefined as empty cells", () => {
    expect(cell(null)).toBe("");
    expect(cell(undefined)).toBe("");
    expect(toCsv([{ name: null, amount: undefined }], COLUMNS)).toBe("Name,Amount\r\n,");
  });

  it("quotes cells that contain a comma", () => {
    expect(cell("Los Angeles, CA")).toBe('"Los Angeles, CA"');
  });

  it("quotes cells that contain a quote and doubles the quote", () => {
    expect(cell('The "best" lab')).toBe('"The ""best"" lab"');
    expect(cell('"')).toBe('""""');
  });

  it("quotes cells that contain a line break", () => {
    expect(cell("line one\nline two")).toBe('"line one\nline two"');
    expect(cell("line one\r\nline two")).toBe('"line one\r\nline two"');
  });

  it.each(["=SUM(A1:A9)", "+1+1", "-2+3", "@cmd"])(
    "prefixes the formula-like text %s with an apostrophe",
    (text) => {
      expect(cell(text)).toBe(`'${text}`);
    }
  );

  it("prefixes text that starts with a tab or a carriage return", () => {
    expect(cell("\t=1+1")).toBe("'\t=1+1");
    expect(cell("\r=1+1")).toBe('"\'\r=1+1"');
  });

  it("prefixes first, then quotes, when a formula also needs quoting", () => {
    expect(cell('=HYPERLINK("http://example.com","x")')).toBe(
      '"\'=HYPERLINK(""http://example.com"",""x"")"'
    );
  });

  it("only looks at the first character for formulas", () => {
    expect(cell("a=b")).toBe("a=b");
    expect(cell("first-last@example.com")).toBe("first-last@example.com");
  });

  it("keeps negative numbers as numbers", () => {
    expect(cell(-5)).toBe("-5");
    expect(cell(-0.5)).toBe("-0.5");
  });

  it("escapes headers the same way as data", () => {
    const csv = toCsv(
      [{ name: "x", amount: 1 }],
      [
        { header: "Name, full", value: (row) => row.name },
        { header: "=Amount", value: (row) => row.amount },
      ]
    );

    expect(csv).toBe('"Name, full",\'=Amount\r\nx,1');
  });
});
