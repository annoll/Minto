import { getTransferDestinations } from "../transfer-destinations";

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
