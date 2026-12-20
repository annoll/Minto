jest.mock("../../../../db/client", () => ({ db: {} }));
import {
  archiveWallet,
  createWallet,
  listWallets,
} from "../wallet-service";
import { createMockDatabase } from "./mock-database";

const existingWallet = {
  id: "wallet-1",
  name: "GCash",
  type: "ewallet",
  startingBalance: 100000,
  balance: 100000,
  isArchived: false,
  createdAt: 1,
  updatedAt: 1,
};

describe("Wallet service", () => {
  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(5000);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("createWallet", () => {
    test("inserts a wallet whose balance equals its starting balance", async () => {
      const { database, state } = createMockDatabase();

      const result = await createWallet(
        {
          id: "wallet-1",
          name: "  Cash ",
          type: "cash",
          startingBalance: 25050,
          styleColor: "#E99A3C",
        },
        database as never,
      );

      expect(state.wallets).toHaveLength(1);
      expect(result).toMatchObject({
        id: "wallet-1",
        name: "Cash",
        type: "cash",
        startingBalance: 25050,
        balance: 25050,
        isArchived: false,
        currency: "PHP",
        styleColor: "#E99A3C",
        createdAt: 5000,
        updatedAt: 5000,
      });
      expect(state.wallets[0]).toEqual(result);
    });

    test("does not insert when the input is invalid", async () => {
      const { database, state } = createMockDatabase();

      await expect(
        createWallet(
          { id: "wallet-1", name: "", type: "cash", startingBalance: 0 },
          database as never,
        ),
      ).rejects.toThrow("name is required");

      expect(state.wallets).toHaveLength(0);
      expect(database.insert).not.toHaveBeenCalled();
    });

    test("rejects a credit wallet without a subtype", async () => {
      const { database, state } = createMockDatabase();

      await expect(
        createWallet(
          { id: "wallet-2", name: "Card", type: "credit", startingBalance: 0 },
          database as never,
        ),
      ).rejects.toThrow("need a subtype");

      expect(state.wallets).toHaveLength(0);
    });
  });

  describe("listWallets", () => {
    test("filters out archived wallets by default", async () => {
      const { database, where, orderBy } = createMockDatabase([existingWallet]);

      const result = await listWallets({}, database as never);

      expect(where).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(1);
      expect(orderBy).not.toHaveBeenCalled();
    });

    test("includes archived wallets when asked", async () => {
      const { database, where, orderBy } = createMockDatabase([
        existingWallet,
        { ...existingWallet, id: "wallet-2", isArchived: true },
      ]);

      const result = await listWallets(
        { includeArchived: true },
        database as never,
      );

      expect(where).not.toHaveBeenCalled();
      expect(orderBy).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(2);
    });
  });

  describe("archiveWallet", () => {
    test("marks the wallet as archived", async () => {
      const { database, state } = createMockDatabase([existingWallet]);

      const result = await archiveWallet("wallet-1", database as never);

      expect(result).toEqual({ id: "wallet-1", isArchived: true });
      expect(state.wallets[0].isArchived).toBe(true);
      expect(state.wallets[0].updatedAt).toBe(5000);
      expect(state.wallets[0].balance).toBe(100000);
    });

    test("does nothing when the wallet is already archived", async () => {
      const { database, state } = createMockDatabase([
        { ...existingWallet, isArchived: true },
      ]);

      await archiveWallet("wallet-1", database as never);

      expect(database.update).not.toHaveBeenCalled();
      expect(state.wallets[0].updatedAt).toBe(1);
    });

    test("throws when the wallet does not exist", async () => {
      const { database } = createMockDatabase();

      await expect(
        archiveWallet("missing", database as never),
      ).rejects.toThrow("Wallet not found");

      expect(database.update).not.toHaveBeenCalled();
    });
  });
});
