import type { Wallet } from "../types";

type TransferWallet = Pick<Wallet, "id" | "type" | "isArchived">;

/** The wallets money can be moved to from `sourceId`. Cards are paid separately. */
export function getTransferDestinations<T extends TransferWallet>(
  wallets: readonly T[],
  sourceId: string,
): T[] {
  return wallets.filter(
    (wallet) => wallet.id !== sourceId && wallet.type !== "credit" && !wallet.isArchived,
  );
}
