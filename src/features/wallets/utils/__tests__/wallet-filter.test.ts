import { filterWallets, getWalletFilterOptions } from "../wallet-filter";

const wallets = [
  { id: "a", type: "cash" as const, isArchived: false },
  { id: "b", type: "credit" as const, isArchived: false },
  { id: "c", type: "credit" as const, isArchived: true },
];

const ids = (list: { id: string }[]) => list.map((wallet) => wallet.id);

describe("filterWallets", () => {
  it("leaves archived wallets out of All and the type filters", () => {
    expect(ids(filterWallets(wallets, "all"))).toEqual(["a", "b"]);
    expect(ids(filterWallets(wallets, "credit"))).toEqual(["b"]);
    expect(ids(filterWallets(wallets, "savings"))).toEqual([]);
  });

  it("shows only archived wallets under Archived", () => {
    expect(ids(filterWallets(wallets, "archived"))).toEqual(["c"]);
  });
});

describe("getWalletFilterOptions", () => {
  it("offers Archived only when something is archived", () => {
    const values = (hasArchived: boolean) =>
      getWalletFilterOptions(hasArchived).map((option) => option.value);

    expect(values(false)).not.toContain("archived");
    expect(values(true).at(-1)).toBe("archived");
  });
});
