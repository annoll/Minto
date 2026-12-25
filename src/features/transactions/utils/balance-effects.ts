type SavedEntry = {
  type: "income" | "expense" | "transfer" | "adjustment";
  amount: number;
  walletId: string;
  destinationWalletId: string | null;
};

/** What a saved transaction added to each wallet it touched. */
export function balanceEffects(entry: SavedEntry) {
  const { type, amount, walletId, destinationWalletId } = entry;

  if (type === "expense") return [{ walletId, amount: -amount }];
  if (type === "transfer" && destinationWalletId) {
    return [
      { walletId, amount: -amount },
      { walletId: destinationWalletId, amount },
    ];
  }

  // Income, and an adjustment, which already carries its sign.
  return [{ walletId, amount }];
}
