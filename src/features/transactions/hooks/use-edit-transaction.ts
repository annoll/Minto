import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import type { Wallet } from "@/features/wallets/types";
import { centavosToInput } from "@/features/wallets/utils/centavos-to-input";
import {
  TransactionRuleError,
  updateTransaction,
} from "../services/transaction-service";
import type { TransactionDetails } from "../types";
import { checkEdit, type EditValues } from "../utils/edit-transaction";
import { resolveEntryDate } from "../utils/entry-date";

/**
 * The edit form's fields, starting from the saved transaction, and saving
 * them. `onSaved` runs after it is saved.
 */
export function useEditTransaction(
  entry: TransactionDetails,
  wallets: Wallet[],
  onSaved: () => void,
) {
  const toast = useToast();
  const [values, setValues] = useState<EditValues>(() => ({
    // An adjustment is edited as the balance the wallet really had.
    amount: centavosToInput(
      entry.type === "adjustment" ? (entry.balanceAfter ?? 0) : entry.amount,
    ),
    walletId: entry.walletId,
    destinationWalletId: entry.destinationWalletId,
    categoryId: entry.categoryId,
    subcategoryId: entry.subcategoryId ?? null,
    note: entry.note ?? "",
    date: entry.date,
  }));
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);
  const check = checkEdit(entry, values, wallets);

  function change(next: Partial<EditValues>) {
    setValues((current) => ({ ...current, ...next }));
    setSaveError(undefined);
  }

  /** Picking the other side's wallet swaps the two. */
  function changeSource(walletId: string) {
    change(
      walletId === values.destinationWalletId
        ? { walletId, destinationWalletId: values.walletId }
        : { walletId },
    );
  }

  /** The new day keeps the entry's time of day, but never lands in the future. */
  function changeDay(day: Date) {
    change({
      date: Math.min(resolveEntryDate(day, new Date(entry.date)), Date.now()),
    });
  }

  async function submit() {
    if (!check.changes || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      await updateTransaction(check.changes);
      toast.success({ title: "Changes saved" });
      // Stays "saving" from here on, so the closing screen can't be used again.
      onSaved();
    } catch (reason) {
      isBusy.current = false;
      setIsSaving(false);
      setSaveError(
        reason instanceof TransactionRuleError
          ? reason.message
          : "Couldn't save. Please try again.",
      );
    }
  }

  return {
    values,
    change,
    changeSource,
    changeDay,
    // Once saved, the new balances would wrongly flag the same amount.
    error: isSaving ? undefined : (saveError ?? check.error),
    warning: isSaving ? undefined : check.warning,
    canSubmit: check.changes !== null && !isSaving,
    isSaving,
    submit,
  };
}
