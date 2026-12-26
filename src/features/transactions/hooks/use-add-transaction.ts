import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useMascotStore } from "@/features/mascot/mascot-store";
import { reactionToEntry } from "@/features/mascot/utils/reactions";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { createId, formatCurrency } from "@/lib/utils";
import {
  createEntry,
  TransactionRuleError,
} from "../services/transaction-service";
import type { Wallet } from "@/features/wallets/types";
import type { EntryType } from "../types";
import { checkAmount } from "../utils/check-amount";
import { resolveEntryDate } from "../utils/entry-date";

/** The add form's fields and saving them. `onSaved` runs after it is saved. */
export function useAddTransaction(
  initialType: EntryType,
  wallets: Wallet[],
  onSaved: () => void,
) {
  const toast = useToast();
  const react = useMascotStore((state) => state.react);
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [note, setNote] = useState("");
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  const options = wallets.filter(
    (wallet) => !wallet.isArchived && (type === "expense" || wallet.type !== "credit"),
  );
  // With a single possible wallet there is nothing to choose.
  const wallet =
    options.find((option) => option.id === walletId) ??
    (options.length === 1 ? options[0] : undefined);

  const centavos = parseMoneyToCentavos(amount) ?? 0;
  const check = wallet ? checkAmount(type, wallet, centavos) : {};
  const canSubmit =
    centavos > 0 && !!categoryId && !!wallet && !check.error && !isSaving;

  /** Wraps a setter so changing a field clears the last save error. */
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setSaveError(undefined);
    };
  }

  function changeType(next: EntryType) {
    if (next === type) return;
    setType(next);
    setCategoryId(null);
    setSaveError(undefined);
  }

  async function submit() {
    if (!canSubmit || !wallet || !categoryId || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      await createEntry({
        id: createId("txn"),
        type,
        amount: centavos,
        walletId: wallet.id,
        categoryId,
        note,
        date: resolveEntryDate(date),
      });
      toast.success({
        title: type === "expense" ? "Expense added" : "Income added",
        description: `${wallet.name}: ${formatCurrency(centavos)}`,
      });
      react(reactionToEntry({ type, amount: centavos, categoryId }));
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
    type,
    changeType,
    amount,
    changeAmount: change(setAmount),
    categoryId,
    changeCategory: change(setCategoryId),
    walletOptions: options,
    wallet,
    changeWallet: change(setWalletId),
    date,
    changeDate: change(setDate),
    note,
    changeNote: change(setNote),
    error: saveError ?? check.error,
    warning: check.warning,
    canSubmit,
    isSaving,
    submit,
  };
}
