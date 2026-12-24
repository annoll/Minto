jest.mock("../../../../db/client", () => ({ db: {} }));
import { asc } from "drizzle-orm";
import { transactions, wallets } from "../../../../db/schema";
import {
  createCardPayment,
  createTransfer,
  InsufficientBalanceError,
  OverpaymentError,
} from "../transfer-service";
import { adjustBalance } from "../wallet-service";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";

const describeWithSqlite = sqlite ? describe : describe.skip;

function setup() {
  const database = createSqliteDatabase();
  const wallet = (
    id: string,
    balance: number,
    extra: Partial<typeof wallets.$inferInsert> = {},
  ) => ({
    id,
    name: id,
    type: "ewallet" as const,
    balance,
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  });

  database
    .insert(wallets)
    .values([
      wallet("gcash", 100000),
      wallet("maya", 500),
      wallet("old", 0, { isArchived: true }),
      wallet("card", -2000, { type: "credit", creditSubtype: "credit_card" }),
    ])
    .run();

  const balances = () =>
    Object.fromEntries(
      database
        .select()
        .from(wallets)
        .orderBy(asc(wallets.id))
        .all()
        .map((row) => [row.id, row.balance]),
    );
  const recorded = () => database.select().from(transactions).all();

  return { database, balances, recorded };
}

const input = {
  id: "t1",
  sourceWalletId: "gcash",
  destinationWalletId: "maya",
  amount: 25000,
};

describeWithSqlite("createTransfer", () => {
  it("moves the money and records one transfer", async () => {
    const { database, balances, recorded } = setup();

    await createTransfer(input, database);

    expect(balances()).toMatchObject({ gcash: 75000, maya: 25500 });
    expect(recorded()).toEqual([
      expect.objectContaining({
        type: "transfer",
        amount: 25000,
        walletId: "gcash",
        destinationWalletId: "maya",
        categoryId: null,
      }),
    ]);
  });

  it("allows moving the whole balance", async () => {
    const { database, balances } = setup();

    await createTransfer({ ...input, amount: 100000 }, database);

    expect(balances()).toMatchObject({ gcash: 0, maya: 100500 });
  });

  it.each([
    ["more than the balance", { amount: 100001 }, InsufficientBalanceError],
    ["a zero amount", { amount: 0 }, "positive integer"],
    ["a fraction of a centavo", { amount: 1.5 }, "positive integer"],
    ["the same wallet twice", { destinationWalletId: "gcash" }, "different wallets"],
    ["a missing wallet", { destinationWalletId: "nope" }, "not found"],
    ["an archived wallet", { destinationWalletId: "old" }, "archived"],
    ["a credit wallet", { destinationWalletId: "card" }, "credit wallet"],
  ])("refuses %s and changes nothing", async (_case, change, error) => {
    const { database, balances, recorded } = setup();
    const before = balances();

    await expect(createTransfer({ ...input, ...change }, database)).rejects.toThrow(error);

    expect(balances()).toEqual(before);
    expect(recorded()).toEqual([]);
  });

  it("rolls the balances back if recording the transfer fails", async () => {
    const { database, balances, recorded } = setup();
    await createTransfer(input, database);
    const before = balances();

    // The same id again breaks the primary key, after both balances changed.
    await expect(createTransfer(input, database)).rejects.toThrow();

    expect(balances()).toEqual(before);
    expect(recorded()).toHaveLength(1);
  });
});

const payment = {
  id: "p1",
  sourceWalletId: "gcash",
  destinationWalletId: "card",
  amount: 1500,
};

describeWithSqlite("createCardPayment", () => {
  it("takes the money and lowers what is owed", async () => {
    const { database, balances, recorded } = setup();

    await createCardPayment(payment, database);

    expect(balances()).toMatchObject({ gcash: 98500, card: -500 });
    expect(recorded()).toEqual([
      expect.objectContaining({ type: "transfer", destinationWalletId: "card" }),
    ]);
  });

  it("allows paying exactly what is owed", async () => {
    const { database, balances } = setup();

    await createCardPayment({ ...payment, amount: 2000 }, database);

    expect(balances()).toMatchObject({ gcash: 98000, card: 0 });
  });

  it.each([
    ["more than is owed", { amount: 2001 }, OverpaymentError],
    ["more than the balance", { sourceWalletId: "maya", amount: 501 }, InsufficientBalanceError],
    ["a wallet that isn't a card", { destinationWalletId: "maya" }, "Only a credit wallet"],
    ["an archived source", { sourceWalletId: "old" }, "archived"],
  ])("refuses %s and changes nothing", async (_case, change, error) => {
    const { database, balances, recorded } = setup();
    const before = balances();

    await expect(createCardPayment({ ...payment, ...change }, database)).rejects.toThrow(error);

    expect(balances()).toEqual(before);
    expect(recorded()).toEqual([]);
  });
});

describeWithSqlite("adjustBalance", () => {
  const adjustment = { id: "a1", walletId: "gcash", balance: 12345 };

  it.each([
    ["down", 12345, 12345 - 100000],
    ["up", 100500, 500],
  ])("records an adjustment %s with its sign", async (_way, balance, amount) => {
    const { database, balances, recorded } = setup();

    await adjustBalance({ ...adjustment, balance }, database);

    expect(balances()).toMatchObject({ gcash: balance });
    expect(recorded()).toEqual([
      expect.objectContaining({
        type: "adjustment",
        amount,
        balanceAfter: balance,
        walletId: "gcash",
        categoryId: null,
        destinationWalletId: null,
      }),
    ]);
  });

  it("records nothing when the balance is already right", async () => {
    const { database, recorded } = setup();

    await adjustBalance({ ...adjustment, balance: 100000 }, database);

    expect(recorded()).toEqual([]);
  });

  it("keeps the balance when the record can't be saved", async () => {
    const { database, balances } = setup();
    await adjustBalance(adjustment, database);
    const before = balances();

    // The same id again breaks the primary key.
    await expect(
      adjustBalance({ ...adjustment, balance: 1 }, database),
    ).rejects.toThrow();

    expect(balances()).toEqual(before);
  });

  it.each([
    ["a negative balance", { balance: -1 }, "zero or more"],
    ["a fraction of a centavo", { balance: 1.5 }, "whole number"],
    ["a credit wallet", { walletId: "card" }, "credit wallet"],
    ["an archived wallet", { walletId: "old" }, "archived"],
    ["a missing wallet", { walletId: "nope" }, "not found"],
  ])("refuses %s and changes nothing", async (_case, change, message) => {
    const { database, balances, recorded } = setup();
    const before = balances();

    await expect(
      adjustBalance({ ...adjustment, ...change }, database),
    ).rejects.toThrow(message);

    expect(balances()).toEqual(before);
    expect(recorded()).toEqual([]);
  });
});
