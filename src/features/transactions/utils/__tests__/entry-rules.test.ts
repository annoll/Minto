import { checkAmount } from "../check-amount";
import { resolveEntryDate } from "../entry-date";

const cash = { name: "Cash", type: "cash" as const, balance: 1000, creditLimit: null };
const card = { name: "Card", type: "credit" as const, balance: -2000, creditLimit: 5000 };

describe("checkAmount", () => {
  it("blocks spending more than a wallet holds", () => {
    expect(checkAmount("expense", cash, 1001).error).toBeDefined();
    expect(checkAmount("expense", cash, 1000)).toEqual({});
    expect(checkAmount("income", cash, 999999)).toEqual({});
  });

  it("only warns when a card goes over its limit", () => {
    expect(checkAmount("expense", card, 3000)).toEqual({});
    expect(checkAmount("expense", card, 3001).warning).toBeDefined();
    expect(checkAmount("expense", card, 3001).error).toBeUndefined();
    expect(checkAmount("expense", { ...card, creditLimit: null }, 999999)).toEqual({});
  });
});

describe("resolveEntryDate", () => {
  const now = new Date(2027, 0, 1, 9, 30);

  it("keeps the time of day on the chosen day", () => {
    expect(resolveEntryDate({ kind: "today" }, now)).toBe(now.getTime());
    expect(resolveEntryDate({ kind: "yesterday" }, now)).toBe(
      new Date(2026, 11, 31, 9, 30).getTime(),
    );
    expect(resolveEntryDate({ kind: "picked", day: new Date(2026, 1, 28) }, now)).toBe(
      new Date(2026, 1, 28, 9, 30).getTime(),
    );
  });
});
