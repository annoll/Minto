import type { TransactionEntry } from "../../transactions/types";
import type { ImportEntry } from "./import-plan";

type Wallet = { id: string; name: string; type: TransactionEntry["destinationType"] };
type Look = { id: string; name: string; icon: string | null; color: string | null };

/** An entry not saved yet, shaped like a saved one so it can be listed. */
export function toPreviewEntry(
  entry: ImportEntry,
  id: string,
  wallets: readonly Wallet[],
  categories: readonly Look[],
): TransactionEntry {
  const category = categories.find((item) => item.id === entry.categoryId);
  const subcategory = categories.find((item) => item.id === entry.subcategoryId);
  const destination = wallets.find((item) => item.id === entry.destinationWalletId);

  return {
    id,
    type: entry.type,
    amount: entry.amount,
    note: entry.note,
    date: entry.date,
    walletId: entry.walletId,
    destinationWalletId: entry.destinationWalletId,
    walletName: wallets.find((item) => item.id === entry.walletId)?.name ?? "",
    destinationName: destination?.name ?? null,
    destinationType: destination?.type ?? null,
    categoryName: category?.name ?? null,
    categoryIcon: category?.icon ?? null,
    categoryColor: category?.color ?? null,
    subcategoryName: subcategory?.name ?? null,
  };
}
