import { formatMonthKey, previousMonthKey, toMonthKey } from "../month";
import { matchesSearch } from "../search";

describe("matchesSearch", () => {
  const target = { texts: ["Lunch sa Café", "Food", "GCash", null], amount: 125050 };

  it("needs every word, ignoring case and accents", () => {
    expect(matchesSearch("", target)).toBe(true);
    expect(matchesSearch("  CAFE gcash ", target)).toBe(true);
    expect(matchesSearch("lunch maya", target)).toBe(false);
  });

  it("finds an amount by how it starts", () => {
    expect(matchesSearch("1250", target)).toBe(true);
    expect(matchesSearch("₱1,250.5", target)).toBe(true);
    expect(matchesSearch("250", target)).toBe(false);
    expect(matchesSearch("250", { texts: [], amount: -25000 })).toBe(true);
  });
});

describe("month keys", () => {
  const today = new Date(2027, 0, 15);

  it("crosses the year", () => {
    expect(toMonthKey(today)).toBe("2027-01");
    expect(previousMonthKey(today)).toBe("2026-12");
    expect(previousMonthKey(new Date(2026, 2, 31))).toBe("2026-02");
  });

  it("names the recent months", () => {
    expect(formatMonthKey("2027-01", today)).toBe("This month");
    expect(formatMonthKey("2026-12", today)).toBe("Last month");
    expect(formatMonthKey("2026-10", today)).toBe("October 2026");
  });
});
