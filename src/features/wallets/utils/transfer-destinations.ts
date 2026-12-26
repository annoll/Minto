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

type ChoiceWallet = TransferWallet & Pick<Wallet, "balance">;

/**
 * The From and To of a new transfer. A card can only be a destination while
 * something is owed on it, which makes the transfer a card payment. A side with
 * just one possible wallet is chosen already.
 */
export function getTransferChoices<T extends ChoiceWallet>(
  wallets: readonly T[],
  sourceId: string | null,
  destinationId: string | null,
) {
  const active = wallets.filter((wallet) => !wallet.isArchived);
  const destinationsFrom = (id?: string) =>
    active.filter(
      (wallet) => wallet.id !== id && (wallet.type !== "credit" || wallet.balance < 0),
    );
  const sources = active.filter(
    (wallet) => wallet.type !== "credit" && destinationsFrom(wallet.id).length > 0,
  );
  const source =
    sources.find((wallet) => wallet.id === sourceId) ??
    (sources.length === 1 ? sources[0] : undefined);
  const destinations = destinationsFrom(source?.id);
  const destination =
    destinations.find((wallet) => wallet.id === destinationId) ??
    (source && destinations.length === 1 ? destinations[0] : undefined);

  return { sources, source, destinations, destination };
}
