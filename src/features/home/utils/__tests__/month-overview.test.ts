import type { TransactionEntry } from "../../../transactions/types";
import { getMonthOverview } from "../month-overview";

const now = new Date(2026, 11, 26).getTime();
const entry = (type: string, amount: number, categoryName: string, day = 5) =>
  ({ type, amount, categoryName, date: new Date(2026, 11, day).getTime() }) as TransactionEntry;

describe("getMonthOverview", () => {
  it("is empty without transactions", () => {
    expect(getMonthOverview([], now)).toEqual({ expense: 0, income: 0, top: [], rest: 0 });
  });

  it("totals the month and keeps the three largest categories", () => {
    const overview = getMonthOverview(
      [
        entry("expense", 500, "Food"),
        entry("expense", 400, "Bills"),
        entry("expense", 300, "Fun"),
        entry("expense", 200, "Care"),
        entry("expense", 100, "Health"),
        entry("income", 9000, "Salary"),
        entry("transfer", 7000, "Food"),
        // November.
        entry("expense", 8000, "Food", 0),
      ],
      now,
    );

    expect(overview).toMatchObject({ expense: 1500, income: 9000, rest: 300 });
    expect(overview.top.map((category) => category.name)).toEqual(["Food", "Bills", "Fun"]);
  });
});
