import type { TransactionEntry } from "../../../transactions/types";
import { getWalletStatistics } from "../wallet-statistics";

// Wednesday, 30 December 2026.
const NOW = new Date(2026, 11, 30, 17).getTime();

function entry(changes: Partial<TransactionEntry>): TransactionEntry {
  return {
    id: Math.random().toString(),
    type: "expense",
    amount: 100,
    note: null,
    date: NOW,
    walletId: "cash",
    destinationWalletId: null,
    walletName: "Cash",
    destinationName: null,
    destinationType: null,
    categoryName: "Food",
    categoryIcon: null,
    categoryColor: null,
    ...changes,
  };
}

const options = { walletId: "cash", isCredit: false, period: "month" as const, now: NOW };

describe("getWalletStatistics", () => {
  it("keeps transfers apart from income and expense", () => {
    const result = getWalletStatistics(
      [
        entry({ type: "income", amount: 5000 }),
        entry({ amount: 1500 }),
        entry({ type: "transfer", amount: 700, destinationWalletId: "bank" }),
        entry({ type: "transfer", amount: 200, walletId: "bank", destinationWalletId: "cash" }),
        entry({ type: "adjustment", amount: -50 }),
      ],
      options,
    );

    expect(result).toMatchObject({
      moneyIn: 5000,
      moneyOut: 1500,
      transfersIn: 200,
      transfersOut: 700,
      count: 5,
    });
  });

  it("leaves out other periods", () => {
    const result = getWalletStatistics(
      [
        entry({ date: new Date(2026, 10, 30).getTime() }),
        entry({ date: new Date(2027, 0, 1).getTime() }),
      ],
      options,
    );

    expect(result.count).toBe(0);
    expect(result.biggest).toBeNull();
  });

  it("puts money in the right week, day and month", () => {
    const entries = [entry({ amount: 300 })];

    const month = getWalletStatistics(entries, options);
    const week = getWalletStatistics(entries, { ...options, period: "week" });
    const year = getWalletStatistics(entries, { ...options, period: "year" });

    expect(month.buckets.map((bucket) => bucket.moneyOut)).toEqual([0, 0, 0, 0, 300]);
    expect(week.buckets.map((bucket) => bucket.moneyOut)).toEqual([0, 0, 300, 0, 0, 0, 0]);
    expect(year.buckets[11]!.moneyOut).toBe(300);
  });

  it("averages over the days so far, in whole centavos", () => {
    const result = getWalletStatistics([entry({ amount: 1000 })], options);

    expect(result.averagePerDay).toBe(33);
  });

  it("splits spending into the top three categories and the rest", () => {
    const result = getWalletStatistics(
      ["A", "B", "C", "D"].map((categoryName, index) =>
        entry({ categoryName, amount: 400 - index * 100 }),
      ),
      options,
    );

    expect(result.top.map((category) => category.name)).toEqual(["A", "B", "C"]);
    expect(result.rest).toBe(100);
  });

  it("counts payments as what comes into a credit card", () => {
    const result = getWalletStatistics(
      [
        entry({ walletId: "card", amount: 900 }),
        entry({ type: "transfer", amount: 400, destinationWalletId: "card" }),
      ],
      { ...options, walletId: "card", isCredit: true },
    );

    expect(result).toMatchObject({ moneyIn: 400, moneyOut: 900 });
  });
});
