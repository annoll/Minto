import type { Wallet } from "../../types";
import { getEditFormValues } from "../edit-form-values";
import { validateWalletForm } from "../wallet-form-schema";

const credit: Wallet = {
  id: "w1",
  name: "Atome",
  type: "credit",
  startingBalance: -50000,
  balance: -50000,
  isArchived: false,
  currency: "PHP",
  styleColor: "#1C1C1E",
  styleIcon: null,
  styleBrand: "atome",
  creditSubtype: "bnpl",
  creditLimit: 1000050,
  billingDay: 5,
  dueDay: 25,
  createdAt: 1,
  updatedAt: 1,
};

describe("getEditFormValues", () => {
  it("gives values that save back to the same details", () => {
    const result = validateWalletForm(getEditFormValues(credit));

    expect(result).toEqual({
      ok: true,
      data: expect.objectContaining({
        name: "Atome",
        brand: "atome",
        icon: null,
        creditSubtype: "bnpl",
        creditLimit: 1000050,
        billingDay: 5,
        dueDay: 25,
      }),
    });
  });

  it("starts with a valid color and icon if a logo wallet switches to icons", () => {
    const values = { ...getEditFormValues(credit), appearance: "icon" as const };

    expect(validateWalletForm(values).ok).toBe(true);
  });
});
