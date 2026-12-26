import type { TransactionEntry } from "../../../transactions/types";
import { getOverview } from "../overview";

const now = new Date(2026, 11, 26).getTime();
const entry = (type: string, amount: number, categoryName: string, month = 11, day = 22) =>
  ({
    type,
    amount,
    categoryName,
    date: new Date(2026, month, day).getTime(),
  }) as TransactionEntry;

describe("getOverview", () => {
  it("is empty without transactions", () => {
    expect(getOverview([], "month", now)).toEqual({
      expense: 0,
      income: 0,
      top: [],
      rest: 0,
    });
  });

  it("totals the period and keeps the three largest categories", () => {
    const overview = getOverview(
      [
        entry("expense", 500, "Food"),
        entry("expense", 400, "Bills"),
        entry("expense", 300, "Fun"),
        entry("expense", 200, "Care"),
        entry("expense", 100, "Health"),
        entry("income", 9000, "Salary"),
        entry("transfer", 7000, "Food"),
      ],
      "month",
      now,
    );

    expect(overview).toMatchObject({ expense: 1500, income: 9000, rest: 300 });
    expect(overview.top.map((category) => category.name)).toEqual(["Food", "Bills", "Fun"]);
  });

  it("widens from week to month to year", () => {
    const entries = [
      entry("expense", 1, "Food"),
      entry("expense", 10, "Food", 11, 5),
      entry("expense", 100, "Food", 2, 5),
    ];
    const spent = (["week", "month", "year"] as const).map(
      (period) => getOverview(entries, period, now).expense,
    );

    expect(spent).toEqual([1, 11, 111]);
  });
});
