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

/** The wallets a card can be paid from: ones that have money in them. */
export function getPaymentSources<T extends TransferWallet & Pick<Wallet, "balance">>(
  wallets: readonly T[],
): T[] {
  return wallets.filter(
    (wallet) => wallet.type !== "credit" && !wallet.isArchived && wallet.balance > 0,
  );
}
