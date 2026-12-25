jest.mock("../../../../db/client", () => ({ db: {} }));
import { eq } from "drizzle-orm";
import { transactions, wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { createCardPayment, createTransfer } from "../../../wallets/services/transfer-service";
import { adjustBalance } from "../../../wallets/services/wallet-service";
import { checkEdit, type EditValues } from "../../utils/edit-transaction";
import {
  createEntry,
  getTransaction,
  updateTransaction,
  type TransactionChanges,
} from "../transaction-service";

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
  const row = (id: string) =>
    database.select().from(transactions).where(eq(transactions.id, id)).get()!;
  const archive = (id: string) =>
    database.update(wallets).set({ isArchived: true }).where(eq(wallets.id, id)).run();

  return { database, balanceOf, row, archive };
}

const entry = { amount: 2500, walletId: "gcash", date: 1000 };
const expense = { ...entry, id: "e1", type: "expense" as const, categoryId: "cat_food" };
const income = { ...entry, id: "i1", type: "income" as const, categoryId: "cat_salary" };
const transfer = { id: "t1", sourceWalletId: "gcash", destinationWalletId: "maya", amount: 4000 };

const expenseEdit = { ...expense, note: "" };
const incomeEdit = { ...income, note: "" };
const transferEdit = {
  id: "t1",
  type: "transfer" as const,
  amount: 4000,
  walletId: "gcash",
  destinationWalletId: "maya",
  date: 1000,
  note: "",
};

describeWithSqlite("updateTransaction", () => {
  it("charges only the difference when an expense grows", async () => {
    const { database, balanceOf, row } = setup();
    await createEntry(expense, database);

    await updateTransaction(
      { ...expenseEdit, amount: 10000, note: "  lunch " },
      database,
    );

    expect(balanceOf("gcash")).toBe(0);
    expect(row("e1")).toMatchObject({ amount: 10000, note: "lunch" });
  });

  it("moves an expense to another wallet", async () => {
    const { database, balanceOf, row } = setup();
    await createEntry(expense, database);

    await updateTransaction({ ...expenseEdit, walletId: "card" }, database);

    expect(balanceOf("gcash")).toBe(10000);
    expect(balanceOf("card")).toBe(-2500);
    expect(row("e1").walletId).toBe("card");
  });

  it("changes the category and date without touching balances", async () => {
    const { database, balanceOf, row } = setup();
    await createEntry(expense, database);
    const before = row("e1");

    await updateTransaction(
      { ...expenseEdit, categoryId: "cat_transport", date: 500 },
      database,
    );

    expect(balanceOf("gcash")).toBe(7500);
    expect(row("e1")).toMatchObject({
      categoryId: "cat_transport",
      date: 500,
      createdAt: before.createdAt,
    });
  });

  it("changes nothing when the wallet can't afford it", async () => {
    const { database, balanceOf, row } = setup();
    await createEntry(expense, database);

    await expect(
      updateTransaction({ ...expenseEdit, amount: 10001 }, database),
    ).rejects.toThrow("enough balance");

    expect(balanceOf("gcash")).toBe(7500);
    expect(row("e1").amount).toBe(2500);
  });

  it("won't lower income that was already spent", async () => {
    const { database, balanceOf } = setup();
    await createEntry({ ...income, walletId: "maya" }, database);
    await createEntry({ ...expense, walletId: "maya" }, database);

    await expect(
      updateTransaction({ ...incomeEdit, walletId: "maya", amount: 2000 }, database),
    ).rejects.toThrow("enough balance");
    await expect(
      updateTransaction({ ...incomeEdit, walletId: "gcash" }, database),
    ).rejects.toThrow("enough balance");

    expect(balanceOf("maya")).toBe(0);
    expect(balanceOf("gcash")).toBe(10000);
  });

  it("keeps the rules of the add form", async () => {
    const { database } = setup();
    await createEntry(income, database);

    await expect(
      updateTransaction({ ...incomeEdit, walletId: "card" }, database),
    ).rejects.toThrow("credit wallet");
    await expect(
      updateTransaction({ ...incomeEdit, categoryId: "cat_food" }, database),
    ).rejects.toThrow("category");
    await expect(updateTransaction(expenseEdit, database)).rejects.toThrow("no longer");
    await expect(
      updateTransaction({ ...expenseEdit, id: "i1" }, database),
    ).rejects.toThrow("type");
  });

  it("changes a transfer's amount and direction", async () => {
    const { database, balanceOf } = setup();
    await createTransfer(transfer, database);

    await updateTransaction({ ...transferEdit, amount: 1000 }, database);
    expect([balanceOf("gcash"), balanceOf("maya")]).toEqual([9000, 1000]);

    // Undoing it first leaves maya empty, so it can't be the source.
    await expect(
      updateTransaction(
        { ...transferEdit, walletId: "maya", destinationWalletId: "gcash" },
        database,
      ),
    ).rejects.toThrow("enough balance");
    expect([balanceOf("gcash"), balanceOf("maya")]).toEqual([9000, 1000]);
  });

  it("changes a card payment up to what is owed", async () => {
    const { database, balanceOf } = setup();
    await createEntry({ ...expense, walletId: "card" }, database);
    await createCardPayment(
      { ...transfer, destinationWalletId: "card", amount: 1000 },
      database,
    );
    const payment = { ...transferEdit, destinationWalletId: "card" };

    await updateTransaction({ ...payment, amount: 2500 }, database);
    expect([balanceOf("gcash"), balanceOf("card")]).toEqual([7500, 0]);

    await expect(
      updateTransaction({ ...payment, amount: 2501 }, database),
    ).rejects.toThrow("overpaid");
    await expect(
      updateTransaction({ ...payment, destinationWalletId: "maya" }, database),
    ).rejects.toThrow("credit wallet");
    expect([balanceOf("gcash"), balanceOf("card")]).toEqual([7500, 0]);
  });

  it("recomputes an adjustment's difference", async () => {
    const { database, balanceOf, row } = setup();
    await adjustBalance({ id: "a1", walletId: "gcash", balance: 12000 }, database);
    await createEntry(expense, database);

    await updateTransaction(
      { id: "a1", type: "adjustment", balance: 9000, note: "recount" },
      database,
    );

    // 10000 before, so -1000, and the later expense still counts.
    expect(row("a1")).toMatchObject({ amount: -1000, balanceAfter: 9000, note: "recount" });
    expect(balanceOf("gcash")).toBe(6500);
  });

  it("refuses an adjustment that changes nothing or predates saved balances", async () => {
    const { database, balanceOf } = setup();
    await adjustBalance({ id: "a1", walletId: "gcash", balance: 12000 }, database);
    const edit = { id: "a1", type: "adjustment" as const, note: "" };

    await expect(
      updateTransaction({ ...edit, balance: 10000 }, database),
    ).rejects.toThrow("previous balance");

    database.update(transactions).set({ balanceAfter: null }).run();
    await expect(
      updateTransaction({ ...edit, balance: 5000 }, database),
    ).rejects.toThrow("can't be edited");
    expect(balanceOf("gcash")).toBe(12000);
  });

  it("refuses while a wallet it used or would use is archived", async () => {
    const { database, balanceOf, archive } = setup();
    await createEntry(expense, database);
    archive("maya");

    await expect(
      updateTransaction({ ...expenseEdit, walletId: "maya" }, database),
    ).rejects.toThrow("archived");

    archive("gcash");
    await expect(
      updateTransaction({ ...expenseEdit, walletId: "card" }, database),
    ).rejects.toThrow("archived");
    expect(balanceOf("gcash")).toBe(7500);
    expect(balanceOf("card")).toBe(0);
  });
});

describeWithSqlite("checkEdit messages", () => {
  it("never says a wallet has a negative amount", async () => {
    const { database } = setup();
    await createTransfer(transfer, database);
    await createEntry({ ...expense, walletId: "maya", amount: 4000 }, database);
    const found = (await getTransaction("t1", database))!;

    const check = checkEdit(
      found,
      {
        amount: "10",
        walletId: "maya",
        destinationWalletId: "gcash",
        categoryId: null,
        note: "",
        date: found.date,
      },
      database.select().from(wallets).all(),
    );

    expect(check.error).toContain("only has");
    expect(check.error).not.toContain("-");
  });
});

/** The form's live check has to agree with what saving would do. */
describeWithSqlite("checkEdit", () => {
  const amounts = [1, 1000, 2000, 2500, 4000, 7500, 9999, 10000, 10001, 20000];
  const ids = ["gcash", "maya", "card"];

  async function scenario() {
    const world = setup();
    await createEntry({ ...expense, walletId: "card", amount: 5000 }, world.database);
    await createEntry({ ...income, walletId: "maya", amount: 3000 }, world.database);
    await createTransfer({ ...transfer, amount: 4000 }, world.database);
    await createCardPayment(
      { ...transfer, id: "p1", destinationWalletId: "card", amount: 2000 },
      world.database,
    );
    await createEntry({ ...expense, id: "e2", walletId: "maya", amount: 6000 }, world.database);
    await adjustBalance({ id: "a1", walletId: "maya", balance: 500 }, world.database);

    return world;
  }

  it.each(["e1", "e2", "i1", "t1", "p1", "a1"])("matches saving for %s", async (id) => {
    let accepted = 0;

    for (const typed of amounts) {
      for (const walletId of ids) {
        for (const destinationWalletId of ids) {
          const { database } = await scenario();
          const found = (await getTransaction(id, database))!;
          // Only choices the form can offer.
          if (found.type === "adjustment" && walletId !== found.walletId) continue;
          if (found.type !== "transfer" && destinationWalletId !== "gcash") continue;
          if (found.type === "income" && walletId === "card") continue;
          if (found.type === "transfer") {
            const isPayment = found.destinationType === "credit";
            if (walletId === "card" || walletId === destinationWalletId) continue;
            if ((destinationWalletId === "card") !== isPayment) continue;
          }

          const values: EditValues = {
            amount: (typed / 100).toFixed(2),
            walletId,
            destinationWalletId:
              found.type === "transfer" ? destinationWalletId : null,
            categoryId: found.categoryId,
            note: "",
            date: found.date,
          };
          const rows = database.select().from(wallets).all();
          const check = checkEdit(found, values, rows);
          const changes: TransactionChanges =
            check.changes ??
            (found.type === "adjustment"
              ? { id, type: "adjustment", balance: typed, note: "" }
              : found.type === "transfer"
                ? { id, type: "transfer", amount: typed, walletId, destinationWalletId, date: 1, note: "" }
                : { id, type: found.type, amount: typed, walletId, categoryId: found.categoryId!, date: 1, note: "" });
          const saved = await updateTransaction(changes, database).then(
            () => true,
            () => false,
          );

          expect({ typed, walletId, destinationWalletId, ok: check.changes !== null })
            .toEqual({ typed, walletId, destinationWalletId, ok: saved });
          if (saved) accepted += 1;
        }
      }
    }

    expect(accepted).toBeGreaterThan(0);
  });
});
