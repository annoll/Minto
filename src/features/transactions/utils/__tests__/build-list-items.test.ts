import type { TransactionEntry } from "../../types";
import { buildListItems } from "../build-list-items";
import { describeTransaction } from "../describe-transaction";

const today = new Date(2026, 11, 24, 18, 0).getTime();

const entry = (changes: Partial<TransactionEntry> = {}): TransactionEntry => ({
  id: "t1",
  type: "expense",
  amount: 25000,
  note: null,
  date: today,
  walletId: "gcash",
  destinationWalletId: null,
  walletName: "GCash",
  destinationName: null,
  destinationType: null,
  categoryName: "Food",
  categoryIcon: "fast-food",
  categoryColor: "#F97316",
  ...changes,
});

describe("describeTransaction", () => {
  it("titles with the note, or the category without one", () => {
    expect(describeTransaction(entry())).toMatchObject({ title: "Food", subtitle: "GCash" });
    expect(describeTransaction(entry({ note: "Lunch" }))).toMatchObject({
      title: "Lunch",
      subtitle: "Food · GCash",
    });
  });

  it("signs income and expense", () => {
    expect(describeTransaction(entry()).amount).toMatch(/^-/);
    expect(describeTransaction(entry({ type: "income" })).amount).toMatch(/^\+/);
  });

  it("shows both wallets of an unsigned transfer, and names card payments", () => {
    const transfer = entry({ type: "transfer", destinationName: "Maya", destinationType: "ewallet" });
    const moved = describeTransaction(transfer);

    expect(moved).toMatchObject({ title: "Transfer", subtitle: "GCash → Maya", color: null });
    expect(moved.amount).not.toMatch(/^[+-]/);
    expect(describeTransaction({ ...transfer, destinationType: "credit" }).title).toBe(
      "Card payment",
    );
  });

  it("keeps the sign of an adjustment", () => {
    const down = describeTransaction(entry({ type: "adjustment", amount: -5000 }));

    expect(down.title).toBe("Balance adjustment");
    expect(down.amount).toMatch(/^-/);
    expect(describeTransaction(entry({ type: "adjustment", amount: 5000 })).amount).toMatch(/^\+/);
  });
});

describe("describeTransaction in one wallet's list", () => {
  it("leaves out the wallet's name", () => {
    expect(describeTransaction(entry(), "gcash").subtitle).toBe("");
    expect(describeTransaction(entry({ note: "Lunch" }), "gcash").subtitle).toBe("Food");
  });

  it("signs a transfer by its direction", () => {
    const transfer = entry({
      type: "transfer",
      destinationWalletId: "maya",
      destinationName: "Maya",
    });

    expect(describeTransaction(transfer, "gcash").amount).toMatch(/^-/);
    expect(describeTransaction(transfer, "maya").amount).toMatch(/^\+/);
  });
});

describe("buildListItems", () => {
  const entries = [
    entry({ id: "a" }),
    entry({ id: "b" }),
    entry({ id: "c", date: new Date(2026, 11, 23, 9, 0).getTime() }),
  ];

  it("puts one header before each day", () => {
    const { items, headerIndices } = buildListItems(entries, { grouped: true, today });

    expect(items.map((item) => (item.kind === "header" ? item.title : item.key))).toEqual([
      "Today",
      "a",
      "b",
      "Yesterday",
      "c",
    ]);
    expect(headerIndices).toEqual([0, 3]);
  });

  it("puts the date on each row when not grouped", () => {
    const { items, headerIndices } = buildListItems(entries, { grouped: false, today });

    expect(items.map((item) => item.kind === "transaction" && item.date)).toEqual([
      "Today",
      "Today",
      "Yesterday",
    ]);
    expect(headerIndices).toEqual([]);
  });
});
