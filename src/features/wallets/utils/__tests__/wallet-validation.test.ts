import {
  validateWalletInput,
  type WalletInput,
} from "../wallet-validation";

const baseInput: WalletInput = {
  id: "wallet-1",
  name: "GCash",
  type: "ewallet",
  startingBalance: 150000,
};

describe("validateWalletInput", () => {
  test("accepts a basic wallet and fills optional fields with null", () => {
    expect(validateWalletInput(baseInput)).toEqual({
      id: "wallet-1",
      name: "GCash",
      type: "ewallet",
      startingBalance: 150000,
      styleColor: null,
      styleIcon: null,
      styleBrand: null,
      creditSubtype: null,
      creditLimit: null,
      billingDay: null,
      dueDay: null,
    });
  });

  test("trims the name and keeps style fields", () => {
    const result = validateWalletInput({
      ...baseInput,
      name: "  Cash on hand  ",
      styleColor: "#E99A3C",
      styleIcon: "cash",
    });

    expect(result.name).toBe("Cash on hand");
    expect(result.styleColor).toBe("#E99A3C");
    expect(result.styleIcon).toBe("cash");
  });

  test("accepts a zero starting balance", () => {
    expect(
      validateWalletInput({ ...baseInput, startingBalance: 0 }).startingBalance,
    ).toBe(0);
  });

  test("rejects a missing id", () => {
    expect(() => validateWalletInput({ ...baseInput, id: "  " })).toThrow(
      "id is required",
    );
  });

  test("rejects an empty or whitespace name", () => {
    expect(() => validateWalletInput({ ...baseInput, name: "   " })).toThrow(
      "name is required",
    );
  });

  test("rejects an unknown wallet type", () => {
    expect(() =>
      validateWalletInput({ ...baseInput, type: "crypto" as never }),
    ).toThrow("Invalid wallet type");
  });

  test.each([10.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 60])(
    "rejects a starting balance that is not a safe integer (%p)",
    (startingBalance) => {
      expect(() =>
        validateWalletInput({ ...baseInput, startingBalance }),
      ).toThrow("integer in centavos");
    },
  );

  describe("credit wallets", () => {
    const creditInput: WalletInput = {
      ...baseInput,
      id: "wallet-2",
      name: "BPI Card",
      type: "credit",
      startingBalance: 0,
      creditSubtype: "credit_card",
    };

    test("accepts a credit wallet with a subtype only", () => {
      const result = validateWalletInput(creditInput);

      expect(result.creditSubtype).toBe("credit_card");
      expect(result.creditLimit).toBeNull();
    });

    test("accepts a credit wallet with limit, billing day and due day", () => {
      const result = validateWalletInput({
        ...creditInput,
        creditLimit: 5000000,
        billingDay: 1,
        dueDay: 31,
      });

      expect(result.creditLimit).toBe(5000000);
      expect(result.billingDay).toBe(1);
      expect(result.dueDay).toBe(31);
    });

    test("requires a subtype", () => {
      expect(() =>
        validateWalletInput({ ...creditInput, creditSubtype: null }),
      ).toThrow("need a subtype");
    });

    test("rejects an unknown subtype", () => {
      expect(() =>
        validateWalletInput({ ...creditInput, creditSubtype: "loan" as never }),
      ).toThrow("Invalid credit subtype");
    });

    test.each([0, -100, 10.5])(
      "rejects a credit limit that is not a positive integer (%p)",
      (creditLimit) => {
        expect(() =>
          validateWalletInput({ ...creditInput, creditLimit }),
        ).toThrow("Credit limit");
      },
    );

    test.each([0, 32, 15.5])("rejects a billing day of %p", (billingDay) => {
      expect(() =>
        validateWalletInput({ ...creditInput, billingDay }),
      ).toThrow("Billing day");
    });

    test.each([0, 32, 15.5])("rejects a due day of %p", (dueDay) => {
      expect(() => validateWalletInput({ ...creditInput, dueDay })).toThrow(
        "Due day",
      );
    });
  });

  describe("non-credit wallets", () => {
    test.each([
      ["a credit subtype", { creditSubtype: "bnpl" as const }],
      ["a credit limit", { creditLimit: 100000 }],
      ["a billing day", { billingDay: 5 }],
      ["a due day", { dueDay: 20 }],
    ])("reject %s", (_label, extra) => {
      expect(() => validateWalletInput({ ...baseInput, ...extra })).toThrow(
        "Only credit wallets",
      );
    });
  });
});
