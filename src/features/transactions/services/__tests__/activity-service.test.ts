jest.mock("../../../../db/client", () => ({ db: {} }));
import { wallets } from "../../../../db/schema";
import { createSqliteDatabase, sqlite } from "../../../../db/__tests__/sqlite-database";
import { addGoalEntry } from "../../../goals/services/goal-contribution-service";
import { createGoal } from "../../../goals/services/goal-service";
import { getLinkedSavings } from "../../../goals/utils/goal-calculations";
import { describeTransaction } from "../../utils/describe-transaction";
import { listActivity } from "../activity-service";
import { createEntry } from "../transaction-service";

const describeWithSqlite = sqlite ? describe : describe.skip;

async function setup() {
  const database = createSqliteDatabase();
  database
    .insert(wallets)
    .values({ id: "cash", name: "Cash", type: "cash", balance: 5000, createdAt: 1, updatedAt: 1 })
    .run();

  for (const [id, walletId] of [["linked", "cash"], ["unlinked", null]] as const) {
    await createGoal(
      id,
      { name: id, targetAmount: 10_000, targetDate: null, icon: "airplane", walletId },
      database,
    );
    await addGoalEntry(
      { id: `${id}-add`, goalId: id, walletId, type: "contribution", amount: 1000, date: 200 },
      database,
    );
  }

  for (const date of [100, 300]) {
    await createEntry(
      { id: `e${date}`, type: "expense", amount: 1, walletId: "cash", categoryId: "cat_food", date },
      database,
    );
  }

  return database;
}

describeWithSqlite("listActivity", () => {
  it("puts linked goal moves among the transactions by date", async () => {
    const database = await setup();

    const rows = await listActivity({}, database);

    expect(rows.map((row) => row.id)).toEqual(["e300", "linked-add", "e100"]);
    expect(describeTransaction(rows[1]!)).toMatchObject({
      title: "To goal · linked",
      subtitle: "Cash",
      goalId: "linked",
    });
    expect(rows[1]!.amount).toBe(-1000);
  });

  it("applies the limit, wallet and date to both", async () => {
    const database = await setup();
    const ids = async (options: Parameters<typeof listActivity>[0]) =>
      (await listActivity(options, database)).map((row) => row.id);

    expect(await ids({ limit: 2 })).toEqual(["e300", "linked-add"]);
    expect(await ids({ since: 200 })).toEqual(["e300", "linked-add"]);
    expect(await ids({ walletId: "other" })).toEqual([]);
  });
});

describe("getLinkedSavings", () => {
  it("counts only what left a wallet", () => {
    expect(
      getLinkedSavings([
        { saved: 1000, walletId: "cash" },
        { saved: 500, walletId: null },
      ]),
    ).toBe(1000);
  });
});
