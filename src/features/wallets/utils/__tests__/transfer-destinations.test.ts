import {
  getPaymentSources,
  getTransferChoices,
  getTransferDestinations,
} from "../transfer-destinations";

it("leaves out the source, credit wallets and archived wallets", () => {
  const wallets = [
    { id: "source", type: "cash" as const, isArchived: false },
    { id: "maya", type: "ewallet" as const, isArchived: false },
    { id: "card", type: "credit" as const, isArchived: false },
    { id: "old", type: "savings" as const, isArchived: true },
  ];

  expect(getTransferDestinations(wallets, "source").map((wallet) => wallet.id)).toEqual([
    "maya",
  ]);
});

it("pays a card only from active, non-credit wallets with money", () => {
  const wallets = [
    { id: "gcash", type: "ewallet" as const, isArchived: false, balance: 100 },
    { id: "empty", type: "cash" as const, isArchived: false, balance: 0 },
    { id: "card", type: "credit" as const, isArchived: false, balance: 100 },
    { id: "old", type: "savings" as const, isArchived: true, balance: 100 },
  ];

  expect(getPaymentSources(wallets).map((wallet) => wallet.id)).toEqual(["gcash"]);
});

describe("getTransferChoices", () => {
  const gcash = { id: "gcash", type: "ewallet" as const, isArchived: false, balance: 500 };
  const bank = { id: "bank", type: "savings" as const, isArchived: false, balance: 900 };
  const card = { id: "card", type: "credit" as const, isArchived: false, balance: -300 };
  const ids = (wallets: { id: string }[]) => wallets.map((wallet) => wallet.id);

  it("offers every other wallet and owed cards, never a card to pay from", () => {
    const choices = getTransferChoices([gcash, bank, card], "gcash", null);

    expect(ids(choices.sources)).toEqual(["gcash", "bank"]);
    expect(ids(choices.destinations)).toEqual(["bank", "card"]);
    expect(choices.destination).toBeUndefined();
  });

  it("leaves out a card with nothing owed", () => {
    const paid = { ...card, balance: 0 };

    expect(ids(getTransferChoices([gcash, bank, paid], "gcash", "card").destinations)).toEqual([
      "bank",
    ]);
  });

  it("chooses a side that has only one possible wallet", () => {
    const choices = getTransferChoices([gcash, card], null, null);

    expect(choices.source?.id).toBe("gcash");
    expect(choices.destination?.id).toBe("card");
  });

  it("drops the destination when it becomes the source", () => {
    const choices = getTransferChoices([gcash, bank, card], "bank", "bank");

    expect(choices.source?.id).toBe("bank");
    expect(choices.destination).toBeUndefined();
  });

  it("has nothing to offer with a single wallet", () => {
    expect(getTransferChoices([gcash], null, null).sources).toEqual([]);
  });
});
