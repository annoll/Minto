jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { createCardPayment, createTransfer } from "../../../wallets/services/transfer-service";
import { adjustBalance } from "../../../wallets/services/wallet-service";
import { createEntry, deleteTransaction, getTransaction } from "../transaction-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

function setup() {
  const database = createSqliteDatabase();
  const wallet = (id: string, balance: number, extra = {}) => ({
    id,
    name: id,
    type: "ewallet" as "ewallet" | "credit",
    balance,
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  });

  database
    .insert(wallets)
    .values([
      wallet("gcash", 10000),
      wallet("maya", 0),
      wallet("card", 0, { type: "credit", creditSubtype: "credit_card" }),
    ])
    .run();

  const balanceOf = (id: string) =>
    database.select().from(wallets).where(eq(wallets.id, id)).get()!.balance;
  const count = () => database.select().from(transactions).all().length;
  const archive = (id: string) =>
    database.update(wallets).set({ isArchived: true }).where(eq(wallets.id, id)).run();

  return { database, balanceOf, count, archive };
}

const entry = { amount: 2500, walletId: "gcash", date: 1000 };
const expense = { ...entry, id: "e1", type: "expense" as const, categoryId: "cat_food" };
const income = { ...entry, id: "i1", type: "income" as const, categoryId: "cat_salary" };
const transfer = { id: "t1", sourceWalletId: "gcash", destinationWalletId: "maya", amount: 4000 };

describeWithSqlite("deleteTransaction", () => {
  it("gives an expense back to the wallet", async () => {
    const { database, balanceOf, count } = setup();
    await createEntry(expense, database);

    await deleteTransaction("e1", database);

    expect(balanceOf("gcash")).toBe(10000);
    expect(count()).toBe(0);
  });

  it("takes income out again", async () => {
    const { database, balanceOf } = setup();
    await createEntry(income, database);

    await deleteTransaction("i1", database);

    expect(balanceOf("gcash")).toBe(10000);
  });

  it("refuses to remove income that was already spent", async () => {
    const { database, balanceOf, count } = setup();
    await createEntry({ ...income, walletId: "maya" }, database);
    await createEntry({ ...expense, walletId: "maya" }, database);

    await expect(deleteTransaction("i1", database)).rejects.toThrow("enough balance");

    expect(balanceOf("maya")).toBe(0);
    expect(count()).toBe(2);
  });

  it("moves a transfer back", async () => {
    const { database, balanceOf } = setup();
    await createTransfer(transfer, database);

    await deleteTransaction("t1", database);

    expect(balanceOf("gcash")).toBe(10000);
    expect(balanceOf("maya")).toBe(0);
  });

  it("changes neither wallet when the transferred money is gone", async () => {
    const { database, balanceOf, count } = setup();
    await createTransfer(transfer, database);
    await createEntry({ ...expense, walletId: "maya" }, database);

    await expect(deleteTransaction("t1", database)).rejects.toThrow("enough balance");

    expect(balanceOf("gcash")).toBe(6000);
    expect(balanceOf("maya")).toBe(1500);
    expect(count()).toBe(2);
  });

  it("owes the card again when its payment is removed", async () => {
    const { database, balanceOf } = setup();
    await createEntry({ ...expense, walletId: "card" }, database);
    await createCardPayment(
      { ...transfer, destinationWalletId: "card", amount: 2500 },
      database,
    );

    await deleteTransaction("t1", database);

    expect(balanceOf("card")).toBe(-2500);
    expect(balanceOf("gcash")).toBe(10000);
  });

  it("refuses to remove a card expense that was already paid", async () => {
    const { database, balanceOf, count } = setup();
    await createEntry({ ...expense, walletId: "card" }, database);
    await createCardPayment(
      { ...transfer, destinationWalletId: "card", amount: 2500 },
      database,
    );

    await expect(deleteTransaction("e1", database)).rejects.toThrow("overpaid");

    expect(balanceOf("card")).toBe(0);
    expect(count()).toBe(2);
  });

  it.each([
    ["raised", 15000],
    ["lowered", 3000],
  ])("undoes an adjustment that %s the balance", async (_way, balance) => {
    const { database, balanceOf } = setup();
    await adjustBalance({ id: "a1", walletId: "gcash", balance }, database);

    await deleteTransaction("a1", database);

    expect(balanceOf("gcash")).toBe(10000);
  });

  it("refuses while either wallet is archived", async () => {
    const { database, balanceOf, count, archive } = setup();
    await createTransfer(transfer, database);
    archive("maya");

    await expect(deleteTransaction("t1", database)).rejects.toThrow("archived");

    expect(balanceOf("gcash")).toBe(6000);
    expect(count()).toBe(1);
  });

  it("says when the transaction is already gone", async () => {
    const { database } = setup();

    await expect(deleteTransaction("nope", database)).rejects.toThrow("no longer exists");
  });
});

describeWithSqlite("getTransaction", () => {
  it("returns a transfer with both wallets", async () => {
    const { database, archive } = setup();
    await createTransfer(transfer, database);
    archive("maya");

    await expect(getTransaction("t1", database)).resolves.toMatchObject({
      walletName: "gcash",
      walletArchived: false,
      destinationName: "maya",
      destinationArchived: true,
    });
  });

  it("returns null for a missing id", async () => {
    const { database } = setup();

    await expect(getTransaction("nope", database)).resolves.toBeNull();
  });
});
