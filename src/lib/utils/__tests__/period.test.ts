import { getPeriodStart } from "../period";

const at = (year: number, month: number, day: number) =>
  new Date(year, month, day).getTime();

describe("getPeriodStart", () => {
  // Saturday, December 26, 2026.
  const now = new Date(2026, 11, 26, 18).getTime();

  it("starts the month and year at their first day", () => {
    expect(getPeriodStart("month", now)).toBe(at(2026, 11, 1));
    expect(getPeriodStart("year", now)).toBe(at(2026, 0, 1));
  });

  it("starts the week on Monday, Sunday being its last day", () => {
    expect(getPeriodStart("week", now)).toBe(at(2026, 11, 21));
    expect(getPeriodStart("week", at(2026, 11, 27))).toBe(at(2026, 11, 21));
    expect(getPeriodStart("week", at(2026, 11, 21))).toBe(at(2026, 11, 21));
    // Into the year before.
    expect(getPeriodStart("week", at(2027, 0, 2))).toBe(at(2026, 11, 28));
  });
});
