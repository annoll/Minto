import { goals, goalContributions } from "../../../../db/schema";

export function createMockDatabase() {
  const state = {
    goal: {
      id: "goal-1",
      name: "Emergency Fund",
      targetAmount: 10000,
      status: "active" as "active" | "completed" | "archived",
      createdAt: 1,
      updatedAt: 1,
      targetDate: null,
      icon: "wallet",
      color: "#16A36A",
    },
    entries: [] as Array<{
      id: string;
      goalId: string;
      type: "contribution" | "withdrawal";
      amount: number;
      date: number;
      walletId: string | null;
      note: string | null;
      createdAt: number;
      updatedAt: number;
    }>,
  };

  const tx = {
    select: jest.fn(() => ({
      from: jest.fn((table: unknown) => ({
        where: jest.fn(() => {
          const rows = table === goals ? [{ ...state.goal }] : state.entries.map((entry) => ({ ...entry }));

          return {
            limit: jest.fn(async (count: number) => rows.slice(0, count)),
            then: (
              resolve: (value: unknown[]) => unknown,
              reject?: (reason: unknown) => unknown,
            ) => Promise.resolve(rows).then(resolve, reject),
          };
        }),
      })),
    })),

    insert: jest.fn((table: unknown) => ({
      values: jest.fn(async (entry: (typeof state.entries)[number]) => {
        if (table === goalContributions) {
          state.entries.push(entry);
        }
      }),
    })),

    update: jest.fn((table: unknown) => ({
      set: jest.fn((values: Record<string, unknown>) => ({
        where: jest.fn(async () => {
          if (table === goals) {
            Object.assign(state.goal, values);
          } else if (table === goalContributions && state.entries[0]) {
            Object.assign(state.entries[0], values);
          }
        }),
      })),
    })),

    delete: jest.fn((table: unknown) => ({
      where: jest.fn(async () => {
        if (table === goalContributions) {
          state.entries.shift();
        }
      }),
    })),
  };

  const database = {
    transaction: jest.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) =>
        callback(tx),
    ),
  };

  return { database, state, tx };
}
