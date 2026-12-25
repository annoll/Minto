import { getNetBalance } from "../net-balance";

describe("getNetBalance", () => {
  it("subtracts what is owed and skips archived wallets", () => {
    expect(getNetBalance([])).toBe(0);
    expect(
      getNetBalance([
        { balance: 100000, isArchived: false },
        { balance: -25050, isArchived: false },
        { balance: 999, isArchived: true },
      ]),
    ).toBe(74950);
  });
});
