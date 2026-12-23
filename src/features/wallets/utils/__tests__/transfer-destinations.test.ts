import { getPaymentSources, getTransferDestinations } from "../transfer-destinations";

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
