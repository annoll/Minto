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

  it("rejects credit until the credit form exists", () => {
    const result = validateWalletForm({
      ...valid,
      type: "credit" as WalletFormValues["type"],
    });

    expect(!result.ok && result.errors.type).toBe("Choose a wallet type.");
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
});
