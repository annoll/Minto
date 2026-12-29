import { parseCsv, protectText, toCsv, unprotectText } from "../csv";
import {
  detectDateOrder,
  formatCsvAmount,
  formatCsvDate,
  parseCsvAmount,
  parseCsvDate,
} from "../csv-values";

describe("CSV text", () => {
  it("reads quotes, commas and line breaks back", () => {
    const rows = [
      ["Date", "Note"],
      ["2026-12-01", 'Lunch, "extra" rice\nand drinks'],
    ];

    expect(parseCsv(`\uFEFF${toCsv(rows)}\r\n\r\n`)).toEqual(rows);
  });

  it("finds a semicolon or tab separator", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("refuses a quote that never ends", () => {
    expect(() => parseCsv('a,"b\n1,2')).toThrow("never ends");
  });

  it("keeps text from running as a formula", () => {
    expect(protectText("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(unprotectText("'=SUM(A1)")).toBe("=SUM(A1)");
    expect(unprotectText("'quoted'")).toBe("'quoted'");
  });
});

describe("amounts", () => {
  it("writes centavos exactly", () => {
    expect(formatCsvAmount(123456)).toBe("1234.56");
    expect(formatCsvAmount(-5)).toBe("-0.05");
  });

  it.each([
    ["1234.56", 123456],
    ["₱1,234.5", 123450],
    ["PHP 80", 8000],
    ["-80.00", -8000],
    ["(80)", -8000],
    ["0.10", 10],
    ["12.5000", 1250],
  ])("reads %s", (text, centavos) => {
    expect(parseCsvAmount(text)).toBe(centavos);
  });

  it.each(["", "abc", "12,50", "1.234,50", "1.234", "--5", "."])("refuses %j", (text) => {
    expect(parseCsvAmount(text)).toBeNull();
  });
});

describe("dates", () => {
  const at = (...args: [number, number, number, number?, number?]) =>
    new Date(args[0], args[1] - 1, args[2], args[3] ?? 12, args[4] ?? 0).getTime();

  it("reads the common layouts", () => {
    expect(parseCsvDate("2026-12-29 07:51", "mdy")).toBe(at(2026, 12, 29, 7, 51));
    expect(parseCsvDate("12/29/2026", "mdy")).toBe(at(2026, 12, 29));
    expect(parseCsvDate("29/12/26 1:05 PM", "dmy")).toBe(at(2026, 12, 29, 13, 5));
    expect(parseCsvDate("Dec 29, 2026", "mdy")).toBe(at(2026, 12, 29));
    expect(parseCsvDate("29 December 2026", "mdy")).toBe(at(2026, 12, 29));
    expect(formatCsvDate(at(2026, 1, 2, 3, 4))).toBe("2026-01-02 03:04");
  });

  it("refuses days that don't exist", () => {
    expect(parseCsvDate("2026-02-30", "mdy")).toBeNull();
    expect(parseCsvDate("13/13/2026", "mdy")).toBeNull();
    expect(parseCsvDate("yesterday", "mdy")).toBeNull();
  });

  it("works out the day and month order", () => {
    expect(detectDateOrder(["01/02/2026", "25/12/2026"])).toEqual({ order: "dmy", isUsed: true });
    expect(detectDateOrder(["2026-12-25"])).toEqual({ order: "mdy", isUsed: false });
  });
});
