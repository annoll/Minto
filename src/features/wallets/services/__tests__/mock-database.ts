type WalletRow = {
  id: string;
  name: string;
  type: string;
  startingBalance: number;
  balance: number;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
};

/**
 * Minimal in-memory stand-in for the Drizzle database. It does not interpret
 * `where` conditions: `where` returns every row, and tests assert that it was
 * called. Real SQL behavior is covered by running the app, not by these tests.
 */
export function createMockDatabase(initialWallets: WalletRow[] = []) {
  const state = {
    wallets: initialWallets.map((row) => ({ ...row })),
    // Results for `select({ count })` queries, used in the order they run.
    counts: [] as number[],
  };

  const whereResult = {
    get: jest.fn(() => (state.wallets[0] ? { ...state.wallets[0] } : undefined)),
    orderBy: jest.fn(async () => state.wallets.map((row) => ({ ...row }))),
    limit: jest.fn(async (count: number) =>
      state.wallets.slice(0, count).map((row) => ({ ...row })),
    ),
  };

  const where = jest.fn(() => whereResult);
  const orderBy = jest.fn(async () => state.wallets.map((row) => ({ ...row })));

  const tx = {
    insert: jest.fn(() => ({
      values: jest.fn(async (row: WalletRow) => {
        state.wallets.push({ ...row });
      }),
    })),

    select: jest.fn((fields?: unknown) => ({
      from: jest.fn(() =>
        fields
          ? { where: jest.fn(() => ({ get: () => ({ count: state.counts.shift() ?? 0 }) })) }
          : { where, orderBy },
      ),
    })),

    delete: jest.fn(() => ({
      where: jest.fn(() => ({
        run: () => {
          state.wallets.shift();
        },
      })),
    })),

    update: jest.fn(() => ({
      set: jest.fn((values: Record<string, unknown>) => ({
        where: jest.fn(() => ({
          run: () => {
            if (state.wallets[0]) {
              Object.assign(state.wallets[0], values);
            }
          },
        })),
      })),
    })),

  };

  const database = {
    ...tx,
    transaction: jest.fn((callback: (transaction: typeof tx) => unknown) => {
      const result = callback(tx);

      // The real driver would commit before an async callback finished.
      if (result instanceof Promise) {
        throw new Error("Transaction callbacks must be synchronous.");
      }

      return result;
    }),
  };

  return { database, state, where, orderBy };
}
