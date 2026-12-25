import type { TransactionEntry } from "../../types";
import {
  filterTransactions,
  getMonthOptions,
  hasFilters,
  NO_FILTERS,
} from "../filter-transactions";

const entry = (id: string, extra: Partial<TransactionEntry> = {}): TransactionEntry => ({
  id,
  type: "expense",
  amount: 25000,
  note: null,
  date: new Date(2026, 11, 10).getTime(),
  walletId: "gcash",
  destinationWalletId: null,
  walletName: "GCash",
  destinationName: null,
  destinationType: null,
  categoryName: "Food",
  categoryIcon: null,
  categoryColor: null,
  ...extra,
});

const entries = [
  entry("food"),
  entry("pay", {
    type: "transfer",
    categoryName: null,
    walletId: "maya",
    walletName: "Maya",
    destinationWalletId: "card",
    destinationName: "BDO",
    destinationType: "credit",
  }),
  entry("old", { date: new Date(2026, 9, 5).getTime(), note: "Jeep" }),
];

const ids = (filters: Partial<typeof NO_FILTERS>) =>
  filterTransactions(entries, { ...NO_FILTERS, ...filters }).map((item) => item.id);

describe("filterTransactions", () => {
  it("keeps everything without filters", () => {
    expect(ids({})).toEqual(["food", "pay", "old"]);
    expect(hasFilters(NO_FILTERS)).toBe(false);
    expect(hasFilters({ ...NO_FILTERS, query: "  " })).toBe(false);
  });

  it("filters by type, wallet on either side, and month", () => {
    expect(ids({ type: "expense" })).toEqual(["food", "old"]);
    expect(ids({ walletId: "card" })).toEqual(["pay"]);
    expect(ids({ month: "2026-10" })).toEqual(["old"]);
    expect(ids({ type: "expense", walletId: "maya" })).toEqual([]);
  });

  it("searches notes, names and the kind", () => {
    expect(ids({ query: "jeep" })).toEqual(["old"]);
    expect(ids({ query: "card payment" })).toEqual(["pay"]);
    expect(ids({ query: "food 250", month: "2026-12" })).toEqual(["food"]);
  });

  it("offers this month, last month and months with entries", () => {
    expect(getMonthOptions(entries, new Date(2026, 11, 25).getTime())).toEqual([
      "2026-12",
      "2026-11",
      "2026-10",
    ]);
  });
});
