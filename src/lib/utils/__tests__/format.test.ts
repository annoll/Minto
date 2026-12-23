import {
  daysBetween,
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDateRange,
  formatDayHeading,
  formatDecimal,
  formatLongDate,
  formatMonthYear,
  formatNumber,
  formatPercent,
  formatRelativeDate,
  formatShortDate,
  splitCentavos,
} from "..";

const day = (year: number, month: number, date: number, hour = 12) =>
  new Date(year, month - 1, date, hour);

const today = day(2026, 12, 23);

describe("dates", () => {
  it("formats standard, long and month/year", () => {
    expect(formatDate(today)).toBe("Dec 23, 2026");
    expect(formatDate(today.getTime())).toBe("Dec 23, 2026");
    expect(formatLongDate(today)).toBe("December 23, 2026");
    expect(formatMonthYear(today)).toBe("December 2026");
  });

  it("formats a short date without the year", () => {
    expect(formatShortDate(day(2027, 1, 5))).toBe("Jan 5");
    expect(formatShortDate(day(2026, 12, 31))).toBe("Dec 31");
  });

  it("counts calendar days, ignoring the time", () => {
    expect(daysBetween(day(2027, 1, 15), day(2027, 2, 14))).toBe(30);
    expect(daysBetween(day(2027, 1, 5, 23), day(2027, 1, 6, 0))).toBe(1);
  });

  it("uses calendar days for Today and Yesterday", () => {
    expect(formatRelativeDate(day(2026, 12, 23, 0), { today })).toBe("Today");
    expect(formatRelativeDate(day(2026, 12, 22, 23), { today })).toBe("Yesterday");
    expect(formatRelativeDate(day(2026, 12, 21), { today })).toBe("Dec 21, 2026");
  });

  it("builds day headings, adding the year for other years", () => {
    expect(formatDayHeading(day(2026, 12, 21), { today })).toMatch(/^Monday.*Dec 21$/);
    expect(formatDayHeading(day(2025, 12, 21), { today })).toMatch(/2025/);
  });

  it("shortens date ranges", () => {
    expect(formatDateRange(day(2026, 12, 1), day(2026, 12, 15))).toBe("Dec 1 – 15, 2026");
    expect(formatDateRange(day(2026, 11, 28), day(2026, 12, 5))).toBe(
      "Nov 28 – Dec 5, 2026",
    );
    expect(formatDateRange(day(2026, 12, 28), day(2027, 1, 3))).toBe(
      "Dec 28, 2026 – Jan 3, 2027",
    );
    expect(formatDateRange(today, today)).toBe("Dec 23, 2026");
  });
});

describe("currency", () => {
  it("formats integer centavos", () => {
    expect(formatCurrency(0)).toBe("₱0.00");
    expect(formatCurrency(123456705)).toBe("₱1,234,567.05");
    expect(formatCurrency(-50)).toBe("-₱0.50");
  });

  it.each([
    [5, "₱0.05"],
    [100000, "₱1,000.00"],
    [-150050, "-₱1,500.50"],
    [-5, "-₱0.05"],
  ])("formats %p centavos as %p", (amount, expected) => {
    expect(formatCurrency(amount)).toBe(expected);
  });

  it("splits into sign, grouped whole pesos and two-digit centavos", () => {
    expect(splitCentavos(842075)).toEqual({ sign: "", whole: "8,420", cents: "75" });
    expect(splitCentavos(-100)).toEqual({ sign: "-", whole: "1", cents: "00" });
  });

  it("takes another currency code", () => {
    expect(formatCurrency(100, { currency: "USD", locale: "en-US" })).toBe("$1.00");
  });

  it("shortens large amounts only", () => {
    expect(formatCurrency(95050, { compact: true })).toBe("₱950.50");
    expect(formatCurrency(1_250_000, { compact: true })).toBe("₱12.5K");
    expect(formatCurrency(-350_000_000, { compact: true })).toBe("-₱3.5M");
  });
});

describe("numbers", () => {
  it("adds separators and controls decimals", () => {
    expect(formatNumber(1234567.891)).toBe("1,234,567.89");
    expect(formatDecimal(5)).toBe("5.00");
  });

  it("makes compact numbers, rolling over to the next unit", () => {
    expect(formatCompactNumber(950)).toBe("950");
    expect(formatCompactNumber(1000)).toBe("1K");
    expect(formatCompactNumber(999_950)).toBe("1M");
    expect(formatCompactNumber(-2_500_000_000)).toBe("-2.5B");
  });

  it("formats percentages out of 100", () => {
    expect(formatPercent(75)).toBe("75%");
    expect(formatPercent(33.333, { maximumDecimals: 1 })).toBe("33.3%");
  });
});
