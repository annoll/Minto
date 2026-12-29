import type { TransactionEntry } from "../../transactions/types";
import type { ImportEntry } from "./import-plan";

type Named = { id: string; name: string };
type Look = Named & { icon: string | null; color: string | null };

/** An entry not saved yet, shaped like a saved one so it can be listed. */
export function toPreviewEntry(
  entry: ImportEntry,
  id: string,
  wallets: readonly Named[],
  categories: readonly Look[],
): TransactionEntry {
  const category = categories.find((item) => item.id === entry.categoryId);
  const subcategory = categories.find((item) => item.id === entry.subcategoryId);

  return {
    id,
    type: entry.type,
    amount: entry.amount,
    note: entry.note,
    date: entry.date,
    walletId: entry.walletId,
    destinationWalletId: null,
    walletName: wallets.find((item) => item.id === entry.walletId)?.name ?? "",
    destinationName: null,
    destinationType: null,
    categoryName: category?.name ?? null,
    categoryIcon: category?.icon ?? null,
    categoryColor: category?.color ?? null,
    subcategoryName: subcategory?.name ?? null,
  };
}
