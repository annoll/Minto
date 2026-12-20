jest.mock("../../../../db/client", () => ({ db: {} }));
import {
  addGoalEntry,
  editGoalEntry,
  deleteGoalEntry,
} from "../goal-contribution-service";
import { createMockDatabase } from "./mock-database";

describe("Goal contribution service", () => {
  test("adds a contribution and updates goal status", async () => {
    const { database, state } = createMockDatabase();

    const result = await addGoalEntry({
      id: "entry-1",
      goalId: "goal-1",
      type: "contribution",
      amount: 10000,
      date: 100,
    }, database as never);

    expect(result.balance).toBe(10000);
    expect(result.status).toBe("completed");
    expect(result.reachedTarget).toBe(true);
    expect(state.entries).toHaveLength(1);
    expect(state.goal.status).toBe("completed");
  });

  test("rejects a withdrawal above available balance", async () => {
    const { database, state } = createMockDatabase();

    await expect(
      addGoalEntry({
        id: "entry-1",
        goalId: "goal-1",
        type: "withdrawal",
        amount: 1000,
        date: 100,
      }, database as never),
    ).rejects.toThrow("Withdrawal exceeds");

    expect(state.entries).toHaveLength(0);
  });

  test("rejects invalid contribution amounts", async () => {
    const { database } = createMockDatabase();

    await expect(
      addGoalEntry({
        id: "entry-1",
        goalId: "goal-1",
        type: "contribution",
        amount: 0,
        date: 100,
      }, database as never),
    ).rejects.toThrow("positive integer");
  });

  test("edits an existing contribution", async () => {
    const { database, state } = createMockDatabase();

    state.entries.push({
      id: "entry-1",
      goalId: "goal-1",
      type: "contribution",
      amount: 5000,
      date: 100,
      walletId: null,
      note: null,
      createdAt: 1,
      updatedAt: 1,
    });

    const result = await editGoalEntry(
      "entry-1",
      {
        type: "contribution",
        amount: 10000,
        date: 200,
      },
      database as never,
    );

    expect(result.balance).toBe(10000);
    expect(result.status).toBe("completed");
    expect(result.reachedTarget).toBe(true);
    expect(state.goal.status).toBe("completed");
  });

  test("deletes an entry and recalculates the balance", async () => {
    const { database, state } = createMockDatabase();

    state.entries.push({
      id: "entry-1",
      goalId: "goal-1",
      type: "contribution",
      amount: 5000,
      date: 100,
      walletId: null,
      note: null,
      createdAt: 1,
      updatedAt: 1,
    });

    const result = await deleteGoalEntry(
      "entry-1",
      database as never,
    );

    expect(result.balance).toBe(0);
    expect(result.status).toBe("active");
    expect(state.goal.status).toBe("active");
    expect(state.entries).toHaveLength(0);
  });

  it("rejects new entries for archived goals", async () => {
    const { database, state } = createMockDatabase();
    state.goal.status = "archived";

    await expect(
      addGoalEntry({
        goalId: "goal-1",
        type: "contribution",
        amount: 1000,
        date: 1,
        walletId: null,
        note: null,
        id: ""
      }, database as never),
    ).rejects.toThrow();
  });
});
