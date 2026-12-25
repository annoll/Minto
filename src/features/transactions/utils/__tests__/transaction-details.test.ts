import type { TransactionDetails } from "../../types";
import {
  getArchivedNotice,
  getEditNotice,
  getDeleteMessage,
  getTransactionDetails,
} from "../transaction-details";

function entry(change: Partial<TransactionDetails> = {}): TransactionDetails {
  return {
    id: "t1",
    type: "expense",
    amount: 25000,
    note: null,
    date: new Date(2026, 11, 24).getTime(),
    walletId: "gcash",
    destinationWalletId: null,
    walletName: "GCash",
    walletType: "ewallet",
    walletArchived: false,
  categoryId: null,
    balanceAfter: null,
    destinationName: null,
    destinationType: null,
    destinationArchived: null,
    categoryName: "Food",
    categoryIcon: "restaurant",
    categoryColor: "#DC5555",
    ...change,
  };
}

const labels = (change: Partial<TransactionDetails>) =>
  getTransactionDetails(entry(change)).rows.map((row) => row.label);

describe("getTransactionDetails", () => {
  it("shows an expense's category, wallet, date and note", () => {
    const details = getTransactionDetails(entry({ note: " lunch " }));

    expect(details).toMatchObject({ screenTitle: "Expense", heading: "Food" });
    expect(details.rows.map((row) => row.value)).toEqual([
      "Food",
      "GCash",
      "December 24, 2026",
      "lunch",
    ]);
  });

  it("labels the rows of each type", () => {
    expect(labels({ type: "income" })).toEqual(["Category", "Received in", "Date"]);
    expect(labels({ type: "transfer", destinationName: "Maya" })).toEqual(["From", "To", "Date"]);
    expect(labels({ type: "adjustment" })).toEqual(["Wallet", "Difference", "Date"]);
  });

  it("shows the balance before and after an adjustment", () => {
    const { rows } = getTransactionDetails(
      entry({ type: "adjustment", amount: -15000, balanceAfter: 85000 }),
    );

    expect(rows.map((row) => row.label)).toEqual([
      "Wallet",
      "Previous balance",
      "Adjusted balance",
      "Difference",
      "Date",
    ]);
    expect(rows[1].value).toContain("1,000.00");
    expect(rows[2].value).toContain("850.00");
    expect(rows[3].value).toMatch(/^-.*150\.00/);
  });

  it("names a card payment", () => {
    const details = getTransactionDetails(
      entry({ type: "transfer", destinationName: "BPI", destinationType: "credit" }),
    );

    expect(details.screenTitle).toBe("Card payment");
  });
});

describe("getArchivedNotice", () => {
  it("names the archived wallet, on either side", () => {
    expect(getArchivedNotice(entry())).toBeNull();
    expect(getArchivedNotice(entry({ walletArchived: true }))).toMatch(/^GCash is archived/);
    expect(
      getArchivedNotice(entry({ destinationName: "Maya", destinationArchived: true })),
    ).toMatch(/^Maya is archived/);
  });
});

describe("getDeleteMessage", () => {
  it.each([
    [{}, "goes back to GCash"],
    [{ type: "income" as const }, "is taken out of GCash"],
    [{ walletType: "credit" }, "is taken off what you owe on GCash"],
    [{ type: "transfer" as const, destinationName: "Maya" }, "moves back from Maya to GCash"],
    [{ type: "adjustment" as const, amount: -5000 }, "goes back to GCash"],
    [{ type: "adjustment" as const, amount: 5000 }, "is taken out of GCash"],
  ])("says what happens to the money (%#)", (change, words) => {
    expect(getDeleteMessage(entry(change))).toContain(words);
  });
});

describe("getEditNotice", () => {
  it("blocks only an adjustment that didn't save its balance", () => {
    expect(getEditNotice(entry())).toBeNull();
    expect(getEditNotice(entry({ type: "adjustment", balanceAfter: 500 }))).toBeNull();
    expect(getEditNotice(entry({ type: "adjustment", balanceAfter: null }))).toMatch(
      /can't be edited/,
    );
  });
});
