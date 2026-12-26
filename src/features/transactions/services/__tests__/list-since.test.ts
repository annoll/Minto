jest.mock("../../../../db/client", () => ({ db: {} }));
import { wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { createEntry, listTransactions } from "../transaction-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

describeWithSqlite("listTransactions since", () => {
  it("leaves out what is dated earlier, keeping the start itself", async () => {
    const database = createSqliteDatabase();
    database
      .insert(wallets)
      .values({ id: "gcash", name: "gcash", type: "ewallet", balance: 1000, createdAt: 1, updatedAt: 1 })
      .run();
    const entry = { type: "expense" as const, amount: 1, walletId: "gcash", categoryId: "cat_food" };
    for (const date of [99, 100, 101]) {
      await createEntry({ ...entry, id: `e${date}`, date }, database);
    }

    const rows = await listTransactions({ since: 100 }, database);

    expect(rows.map((row) => row.id)).toEqual(["e101", "e100"]);
  });
});
