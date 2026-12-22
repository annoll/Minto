import { daysBetween, formatShortDate, getStatementDates } from "../statement-dates";

const dates = (billing: number | null, due: number | null, today: Date) => {
  const result = getStatementDates(billing, due, today);

  return {
    closes: result.closes ? formatShortDate(result.closes) : null,
    due: result.due ? formatShortDate(result.due) : null,
  };
};

describe("getStatementDates", () => {
  it("puts the due date in the next month when the due day is before the statement day", () => {
    // Statement closes Jan 15, and the payment is due the following Feb 14.
    expect(dates(15, 14, new Date(2026, 11, 22))).toEqual({
      closes: "Jan 15",
      due: "Feb 14",
    });
  });

  it("keeps the due date in the same month when the due day is after the statement day", () => {
    expect(dates(5, 25, new Date(2026, 11, 22))).toEqual({
      closes: "Jan 5",
      due: "Jan 25",
    });
  });

  it("uses this month while the statement day hasn't passed", () => {
    expect(dates(25, 5, new Date(2026, 11, 22))).toEqual({
      closes: "Dec 25",
      due: "Jan 5",
    });
  });

  it("counts today as the statement day", () => {
    expect(dates(22, 10, new Date(2026, 11, 22))).toEqual({
      closes: "Dec 22",
      due: "Jan 10",
    });
  });

  it("treats the same day for both as due next month", () => {
    expect(dates(10, 10, new Date(2026, 11, 1))).toEqual({
      closes: "Dec 10",
      due: "Jan 10",
    });
  });

  it("rolls over the year", () => {
    const result = getStatementDates(15, 14, new Date(2026, 11, 22));

    expect(result.closes?.getFullYear()).toBe(2027);
    expect(result.due?.getFullYear()).toBe(2027);
  });

  it("uses the last day of a short month", () => {
    expect(dates(31, 30, new Date(2027, 1, 10))).toEqual({
      closes: "Feb 28",
      due: "Mar 30",
    });
    expect(dates(31, 31, new Date(2026, 3, 1))).toEqual({
      closes: "Apr 30",
      due: "May 31",
    });
  });

  it("handles a missing statement day or due day", () => {
    expect(dates(null, null, new Date(2026, 11, 22))).toEqual({ closes: null, due: null });
    expect(dates(15, null, new Date(2026, 11, 22))).toEqual({ closes: "Jan 15", due: null });
    expect(dates(null, 5, new Date(2026, 11, 22))).toEqual({ closes: null, due: "Jan 5" });
  });
});

describe("formatShortDate", () => {
  it("formats the month and day", () => {
    expect(formatShortDate(new Date(2027, 0, 5))).toBe("Jan 5");
    expect(formatShortDate(new Date(2026, 11, 31))).toBe("Dec 31");
  });
});

describe("daysBetween", () => {
  it("counts the days from the statement to the due date", () => {
    expect(daysBetween(new Date(2027, 0, 5), new Date(2027, 0, 8))).toBe(3);
    expect(daysBetween(new Date(2027, 0, 15), new Date(2027, 1, 14))).toBe(30);
    expect(daysBetween(new Date(2026, 11, 20), new Date(2027, 0, 5))).toBe(16);
  });

  it("ignores the time of day", () => {
    expect(daysBetween(new Date(2027, 0, 5, 23, 59), new Date(2027, 0, 6, 0, 1))).toBe(1);
  });
});
