jest.mock("../../../../db/client", () => ({ db: {} }));
import {
  deleteWallet,
  getWallet,
  restoreWallet,
  updateWallet,
  WalletInUseError,
} from "../wallet-service";
import { createMockDatabase } from "./mock-database";

const wallet = {
  id: "wallet-1",
  name: "GCash",
  type: "ewallet",
  startingBalance: 100000,
  balance: 80000,
  isArchived: false,
  styleColor: "#007DFE",
  styleIcon: null,
  styleBrand: "gcash",
  creditSubtype: null,
  creditLimit: null,
  billingDay: null,
  dueDay: null,
  createdAt: 1,
  updatedAt: 1,
};

describe("wallet edit, restore and delete", () => {
  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(5000);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("getWallet returns null when nothing is found", async () => {
    const { database } = createMockDatabase();

    expect(await getWallet("nope", database as never)).toBeNull();
  });

  test("updateWallet changes the name and look but not the money", async () => {
    const { database, state } = createMockDatabase([wallet]);

    await updateWallet("wallet-1", { name: "  Main GCash " }, database as never);

    expect(state.wallets[0]).toMatchObject({
      name: "Main GCash",
      styleBrand: "gcash",
      startingBalance: 100000,
      balance: 80000,
      updatedAt: 5000,
    });
  });

  test("updateWallet rejects an empty name and saves nothing", async () => {
    const { database, state } = createMockDatabase([wallet]);

    await expect(
      updateWallet("wallet-1", { name: "  " }, database as never),
    ).rejects.toThrow("Wallet name is required.");
    expect(state.wallets[0]?.name).toBe("GCash");
  });

  test("updateWallet rejects credit details on a non-credit wallet", async () => {
    const { database } = createMockDatabase([wallet]);

    await expect(
      updateWallet("wallet-1", { creditLimit: 1000 }, database as never),
    ).rejects.toThrow("Only credit wallets can have credit details.");
  });

  test("restoreWallet unarchives a wallet", async () => {
    const { database, state } = createMockDatabase([
      { ...wallet, isArchived: true },
    ]);

    await restoreWallet("wallet-1", database as never);

    expect(state.wallets[0]?.isArchived).toBe(false);
  });

  test("deleteWallet removes a wallet nothing refers to", async () => {
    const { database, state } = createMockDatabase([wallet]);

    await deleteWallet("wallet-1", database as never);

    expect(state.wallets).toHaveLength(0);
  });

  test.each([
    ["transactions", [1, 0]],
    ["goal contributions", [0, 2]],
  ])("deleteWallet keeps a wallet with %s", async (_label, counts) => {
    const { database, state } = createMockDatabase([wallet]);
    state.counts.push(...counts);

    await expect(
      deleteWallet("wallet-1", database as never),
    ).rejects.toBeInstanceOf(WalletInUseError);
    expect(state.wallets).toHaveLength(1);
  });

  test("deleteWallet fails for a missing wallet", async () => {
    const { database } = createMockDatabase();

    await expect(deleteWallet("nope", database as never)).rejects.toThrow(
      "Wallet not found.",
    );
  });
});
