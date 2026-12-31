import type { TransactionEntry } from "../../../transactions/types";
import { getLastClosing, getStatementBalance } from "../statement-balance";

function entry(changes: Partial<TransactionEntry>): TransactionEntry {
  return {
    id: Math.random().toString(),
    type: "expense",
    amount: 100,
    note: null,
    date: new Date(2026, 11, 28).getTime(),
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

const today = new Date(2026, 11, 31);
const card = { walletId: "card", billingDay: 25, dueDay: 15, today };

describe("getLastClosing", () => {
  it("is this month's once it has passed, and last month's until then", () => {
    expect(getLastClosing(25, today)).toEqual(new Date(2026, 11, 25));
    expect(getLastClosing(31, today)).toEqual(new Date(2026, 10, 30));
    expect(getLastClosing(31, new Date(2027, 0, 10))).toEqual(new Date(2026, 11, 31));
  });
});

describe("getStatementBalance", () => {
  it("leaves out spending after the closing day", () => {
    const result = getStatementBalance({
      ...card,
      balance: -1500,
      transactions: [entry({ amount: 500 })],
    });

    expect(result).toMatchObject({ amount: 1000, remaining: 1000 });
    expect(result.due).toEqual(new Date(2027, 0, 15));
  });

  it("takes payments made since then off what is left", () => {
    const payment = entry({
      type: "transfer",
      amount: 400,
      walletId: "bank",
      destinationWalletId: "card",
    });
    const result = getStatementBalance({ ...card, balance: -600, transactions: [payment] });

    expect(result).toMatchObject({ amount: 1000, remaining: 600 });
  });

  it("is zero when nothing was owed at closing", () => {
    const result = getStatementBalance({
      ...card,
      balance: -500,
      transactions: [entry({ amount: 500 })],
    });

    expect(result).toMatchObject({ amount: 0, remaining: 0 });
  });

  it("gives both periods and what the open cycle has spent", () => {
    const result = getStatementBalance({
      ...card,
      balance: -800,
      transactions: [
        entry({ amount: 500 }),
        entry({ amount: 300, date: new Date(2026, 11, 20).getTime() }),
      ],
    });

    expect(result.from).toEqual(new Date(2026, 10, 26));
    expect(result.closed).toEqual(new Date(2026, 11, 25));
    expect(result.current).toEqual({
      from: new Date(2026, 11, 26),
      closes: new Date(2027, 0, 25),
      due: new Date(2027, 1, 15),
      spent: 500,
    });
  });
});
