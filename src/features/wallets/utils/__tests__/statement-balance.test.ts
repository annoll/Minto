import type { TransactionEntry } from "../../../transactions/types";
import { getLastClosing, getStatements } from "../statement-balance";

function entry(changes: Partial<TransactionEntry>): TransactionEntry {
  return {
    id: Math.random().toString(),
    type: "expense",
    amount: 3000,
    note: null,
    date: new Date(2026, 11, 20).getTime(),
    walletId: "card",
    destinationWalletId: null,
    walletName: "Card",
    destinationName: null,
    destinationType: null,
    categoryName: null,
    categoryIcon: null,
    categoryColor: null,
    ...changes,
  };
}

const payment = (amount: number) =>
  entry({
    type: "transfer",
    amount,
    walletId: "bank",
    destinationWalletId: "card",
    date: new Date(2027, 0, 8).getTime(),
  });

// Billing day 5: the last cycle is Dec 6 to Jan 5.
const card = {
  walletId: "card",
  balance: -5000,
  createdAt: new Date(2026, 11, 1).getTime(),
  billingDay: 5,
  dueDay: 25,
  today: new Date(2027, 0, 10),
};

describe("getLastClosing", () => {
  it("is this month's once it has passed, and last month's until then", () => {
    const today = new Date(2026, 11, 31);

    expect(getLastClosing(25, today)).toEqual(new Date(2026, 11, 25));
    expect(getLastClosing(31, today)).toEqual(new Date(2026, 10, 30));
    expect(getLastClosing(31, new Date(2027, 0, 10))).toEqual(new Date(2026, 11, 31));
  });
});

describe("getStatements", () => {
  it("turns a closed cycle's spending into the last statement", () => {
    const { last, current } = getStatements({ ...card, transactions: [entry({})] });

    expect(last).toEqual({
      from: new Date(2026, 11, 6),
      to: new Date(2027, 0, 5),
      due: new Date(2027, 0, 25),
      amount: 3000,
      remaining: 3000,
    });
    expect(current).toEqual({
      from: new Date(2027, 0, 6),
      to: new Date(2027, 1, 5),
      spent: 0,
    });
  });

  it("takes later payments off what is left, never below zero", () => {
    const paidPart = getStatements({ ...card, transactions: [entry({}), payment(1000)] });
    const paidOver = getStatements({ ...card, transactions: [entry({}), payment(4000)] });

    expect(paidPart.last?.remaining).toBe(2000);
    expect(paidOver.last?.remaining).toBe(0);
  });

  it("has no statement until a cycle closes after the card was added", () => {
    const { last, current } = getStatements({
      ...card,
      createdAt: new Date(2026, 11, 31).getTime(),
      today: new Date(2026, 11, 31),
      transactions: [],
    });

    expect(last).toBeNull();
    // What was owed already isn't counted as this cycle's spending.
    expect(current.spent).toBe(0);
  });
});
