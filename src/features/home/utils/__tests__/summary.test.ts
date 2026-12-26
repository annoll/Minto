import type { TransactionEntry } from "../../../transactions/types";
import type { Wallet } from "../../../wallets/types";
import { buildSummary } from "../summary";

const now = new Date(2026, 11, 26, 12).getTime();
const on = (day: number) => new Date(2026, 11, day, 9).getTime();

const card = (id: string, extra: Partial<Wallet> = {}) =>
  ({
    id,
    name: id,
    type: "credit",
    balance: -150000,
    isArchived: false,
    billingDay: 20,
    dueDay: 27,
    ...extra,
  }) as Wallet;

const entry = (day: number, categoryName: string, amount: number, type = "expense") =>
  ({ type, amount, date: on(day), categoryName }) as TransactionEntry;

describe("buildSummary", () => {
  it("says there was no spending when there is nothing to tell", () => {
    expect(buildSummary([], [], now)).toEqual([{ kind: "no-spending" }]);
  });

  it("reminds about the very next due day, even across the statement day", () => {
    const [first] = buildSummary([card("bdo")], [], now);

    expect(first).toMatchObject({ kind: "card-due", owed: 150000, days: 1 });
  });

  it("skips cards that are paid, archived, undated or not due soon", () => {
    const wallets = [
      card("paid", { balance: 0 }),
      card("old", { isArchived: true }),
      card("undated", { dueDay: null }),
      card("later", { dueDay: 10 }),
      card("cash", { type: "cash" }),
    ];

    expect(buildSummary(wallets, [], now)).toEqual([{ kind: "no-spending" }]);
  });

  it("includes the seventh day and puts the soonest first, at most two", () => {
    const wallets = [
      card("week", { dueDay: 2 }),
      card("today", { dueDay: 26 }),
      card("tomorrow"),
    ];

    expect(
      buildSummary(wallets, [], now).map((s) => s.kind === "card-due" && s.wallet.id),
    ).toEqual(["today", "tomorrow", false]);
    expect(buildSummary([wallets[0]!], [], now)[0]).toMatchObject({ days: 7 });
  });

  it("adds up today's expenses by category, largest first", () => {
    const [today, extra] = buildSummary(
      [],
      [
        entry(26, "Food", 1000),
        entry(26, "Bills", 5000),
        entry(26, "Food", 2000),
        entry(26, "Food", 9999, "transfer"),
      ],
      now,
    );

    expect(today).toMatchObject({ kind: "spent-today", total: 8000 });
    expect(today?.kind === "spent-today" && today.categories.map((c) => c.name)).toEqual([
      "Bills",
      "Food",
    ]);
    expect(extra).toBeUndefined();
  });

  it("names this month's top category once there are earlier days", () => {
    const sentences = buildSummary(
      [],
      [entry(26, "Bills", 500), entry(3, "Food", 2000), entry(4, "Food", 1)],
      now,
    );

    expect(sentences[1]).toMatchObject({
      kind: "top-category",
      category: { name: "Food", total: 2001 },
    });
  });

  it("stops at three sentences", () => {
    const wallets = [card("a"), card("b")];

    expect(
      buildSummary(wallets, [entry(3, "Food", 100)], now).map((s) => s.kind),
    ).toEqual(["card-due", "card-due", "no-spending"]);
  });

  it("announces payday before the day's spending", () => {
    const sentences = buildSummary(
      [],
      [entry(26, "Salary", 2500000, "income"), entry(26, "Bonus", 100, "income")],
      now,
    );

    expect(sentences.map((s) => s.kind)).toEqual(["income-today", "no-spending"]);
    expect(sentences[0]).toMatchObject({ total: 2500100, payday: true });
    expect(
      buildSummary([], [entry(26, "Freelance", 100, "income")], now)[0],
    ).toMatchObject({ kind: "income-today", payday: false });
  });

  it("totals the month's income when none came today", () => {
    const sentences = buildSummary(
      [],
      [entry(15, "Salary", 2000, "income"), entry(3, "Food", 100)],
      now,
    );

    expect(sentences.map((s) => s.kind)).toEqual([
      "no-spending",
      "month-income",
      "top-category",
    ]);
    expect(sentences[1]).toMatchObject({ total: 2000 });
  });
});
