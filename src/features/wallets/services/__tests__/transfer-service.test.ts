jest.mock("../../../../db/client", () => ({ db: {} }));
import { asc } from "drizzle-orm";
import { transactions, wallets } from "../../../../db/schema";
import { createTransfer, InsufficientBalanceError } from "../transfer-service";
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
