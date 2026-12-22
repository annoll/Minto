import {
  validateWalletForm,
  type WalletFormValues,
} from "../wallet-form-schema";

const valid: WalletFormValues = {
  type: "ewallet",
  name: "GCash",
  startingBalance: "1,250.50",
  appearance: "icon",
  color: "#128457",
  icon: "wallet-outline",
  brand: null,
  creditSubtype: null,
  creditLimit: "",
  billingDay: "",
  dueDay: "",
};

describe("validateWalletForm", () => {
  it("accepts valid values and converts the balance to centavos", () => {
    const result = validateWalletForm(valid);

    expect(result).toEqual({
      ok: true,
      data: {
        type: "ewallet",
        name: "GCash",
        startingBalance: 125050,
        color: "#128457",
        icon: "wallet-outline",
        brand: null,
        creditSubtype: null,
        creditLimit: null,
        billingDay: null,
        dueDay: null,
      },
    });
  });

  it("trims the name", () => {
    const result = validateWalletForm({ ...valid, name: "  GCash  " });

    expect(result.ok && result.data.name).toBe("GCash");
  });

  it("treats an empty balance as zero", () => {
    const result = validateWalletForm({ ...valid, startingBalance: "" });

    expect(result.ok && result.data.startingBalance).toBe(0);
  });

  it("requires a name", () => {
    const result = validateWalletForm({ ...valid, name: "   " });

    expect(result).toEqual({
      ok: false,
      errors: { name: "Enter a name for this wallet." },
    });
  });

  it("limits the name to 30 characters", () => {
    const result = validateWalletForm({ ...valid, name: "a".repeat(31) });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors.name).toBe("Use 30 characters or fewer.");
  });

  it("rejects an invalid amount", () => {
    const result = validateWalletForm({ ...valid, startingBalance: "1.2.3" });

    expect(!result.ok && result.errors.startingBalance).toBe(
      "Enter a valid amount.",
    );
  });

  it("rejects colors and icons that are not presets", () => {
    const result = validateWalletForm({
      ...valid,
      color: "#000000",
      icon: "skull-outline",
    });

    expect(!result.ok && result.errors.color).toBe("Choose a color.");
    expect(!result.ok && result.errors.icon).toBe("Choose an icon.");
  });

  it("uses the brand color and no icon for a logo wallet", () => {
    const result = validateWalletForm({
      ...valid,
      appearance: "logo",
      brand: "gcash",
    });

    expect(result.ok && result.data).toMatchObject({
      color: "#007DFE",
      icon: null,
      brand: "gcash",
    });
  });

  it("ignores the icon-mode color and icon when a logo is chosen", () => {
    const result = validateWalletForm({
      ...valid,
      appearance: "logo",
      brand: "maya",
      color: "#000000",
      icon: "skull-outline",
    });

    expect(result.ok && result.data.color).toBe("#112432");
  });

  it("requires a known brand in logo mode", () => {
    const none = validateWalletForm({ ...valid, appearance: "logo", brand: null });
    const unknown = validateWalletForm({ ...valid, appearance: "logo", brand: "nope" });

    expect(!none.ok && none.errors.brand).toBe("Choose a logo.");
    expect(!unknown.ok && unknown.errors.brand).toBe("Choose a logo.");
  });

  it("drops a leftover brand in icon mode", () => {
    const result = validateWalletForm({ ...valid, brand: "gcash" });

    expect(result.ok && result.data.brand).toBeNull();
    expect(result.ok && result.data.icon).toBe("wallet-outline");
  });

  it("reports every failing field at once", () => {
    const result = validateWalletForm({
      ...valid,
      name: "",
      startingBalance: "x",
    });

    expect(!result.ok && Object.keys(result.errors).sort()).toEqual([
      "name",
      "startingBalance",
    ]);
  });

  describe("credit wallets", () => {
    const credit: WalletFormValues = {
      ...valid,
      type: "credit",
      startingBalance: "5,000",
      creditSubtype: "credit_card",
      creditLimit: "50,000",
      billingDay: "15",
      dueDay: "5",
    };

    it("stores the credit details and the amount owed as a negative balance", () => {
      const result = validateWalletForm(credit);

      expect(result.ok && result.data).toMatchObject({
        type: "credit",
        startingBalance: -500000,
        creditSubtype: "credit_card",
        creditLimit: 5000000,
        billingDay: 15,
        dueDay: 5,
      });
    });

    it("does not turn a zero balance into negative zero", () => {
      const result = validateWalletForm({ ...credit, startingBalance: "" });

      expect(result.ok && Object.is(result.data.startingBalance, 0)).toBe(true);
    });

    it("allows the limit and days to be left empty", () => {
      const result = validateWalletForm({
        ...credit,
        creditSubtype: "bnpl",
        creditLimit: "",
        billingDay: "",
        dueDay: "",
      });

      expect(result.ok && result.data).toMatchObject({
        creditSubtype: "bnpl",
        creditLimit: null,
        billingDay: null,
        dueDay: null,
      });
    });

    it("requires a credit type", () => {
      const result = validateWalletForm({ ...credit, creditSubtype: null });

      expect(!result.ok && result.errors.creditSubtype).toBe("Choose a credit type.");
    });

    it("rejects a zero or malformed limit", () => {
      const zero = validateWalletForm({ ...credit, creditLimit: "0" });
      const bad = validateWalletForm({ ...credit, creditLimit: "1.2.3" });

      expect(!zero.ok && zero.errors.creditLimit).toBe("Enter a limit above zero.");
      expect(!bad.ok && bad.errors.creditLimit).toBe("Enter a limit above zero.");
    });

    it("rejects days outside 1 to 31", () => {
      const result = validateWalletForm({ ...credit, billingDay: "0", dueDay: "32" });

      expect(!result.ok && result.errors.billingDay).toBe("Enter a day from 1 to 31.");
      expect(!result.ok && result.errors.dueDay).toBe("Enter a day from 1 to 31.");
    });

    it("ignores credit values for other wallet types", () => {
      const result = validateWalletForm({
        ...credit,
        type: "debit",
        creditSubtype: "credit_card",
      });

      expect(result.ok && result.data).toMatchObject({
        type: "debit",
        startingBalance: 500000,
        creditSubtype: null,
        creditLimit: null,
        billingDay: null,
        dueDay: null,
      });
    });
  });
});
