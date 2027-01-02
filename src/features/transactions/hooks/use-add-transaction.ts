import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { isOverBudget } from "@/features/budgets/services/budget-overview-service";
import { useMascotStore } from "@/features/mascot/mascot-store";
import {
  reactionToEntry,
  reactionToTransfer,
} from "@/features/mascot/utils/reactions";
import {
  createCardPayment,
  createTransfer,
  InsufficientBalanceError,
  OverpaymentError,
} from "@/features/wallets/services/transfer-service";
import { syncReminders } from "@/features/installments/services/reminder-scheduler";
import { getCreditUsage } from "@/features/wallets/utils/credit-usage";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { checkTransferAmount } from "@/features/wallets/utils/transfer-amount";
import { getTransferChoices } from "@/features/wallets/utils/transfer-destinations";
import { createId, formatCurrency } from "@/lib/utils";
import {
  createEntry,
  getLastUsedWallets,
  TransactionRuleError,
} from "../services/transaction-service";
import type { Wallet } from "@/features/wallets/types";
import type { EntryType } from "../types";
import { checkAmount } from "../utils/check-amount";
import { resolveEntryDate } from "../utils/entry-date";

export type AddType = EntryType | "transfer";

/** The add form's fields and saving them. `onSaved` runs after it is saved. */
export function useAddTransaction(
  initialType: AddType,
  wallets: Wallet[],
  onSaved: () => void,
  initialWalletId: string | null = null,
) {
  const toast = useToast();
  const react = useMascotStore((state) => state.react);
  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subcategoryId, setSubcategoryId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(initialWalletId);
  const [sourceId, setSourceId] = useState<string | null>(initialWalletId);
  const [destinationId, setDestinationId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [note, setNote] = useState("");
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Read once. Without it the form still works, with nothing chosen.
  const [lastUsed] = useState(() => {
    try {
      return getLastUsedWallets();
    } catch {
      return { expense: null, income: null, transfer: null };
    }
  });
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  const isTransfer = type === "transfer";
  const options = wallets.filter(
    (wallet) => !wallet.isArchived && (type !== "income" || wallet.type !== "credit"),
  );
  // With a single possible wallet there is nothing to choose.
  const wallet =
    options.find((option) => option.id === walletId) ??
    options.find((option) => type !== "transfer" && option.id === lastUsed[type]) ??
    (options.length === 1 ? options[0] : undefined);

  const transfer = getTransferChoices(wallets, sourceId ?? lastUsed.transfer, destinationId);
  const { source, destination } = transfer;
  const isPayment = destination?.type === "credit";

  const centavos = parseMoneyToCentavos(amount) ?? 0;
  const check: { error?: string; warning?: string } = isTransfer
    ? source
      ? checkTransferAmount(
          amount,
          source.balance,
          destination && isPayment
            ? getCreditUsage(destination.balance, destination.creditLimit).used
            : undefined,
        )
      : {}
    : wallet
      ? checkAmount(type, wallet, centavos)
      : {};
  const isFilled = isTransfer
    ? !!source && !!destination
    : !!categoryId && !!wallet;
  const canSubmit = centavos > 0 && isFilled && !check.error && !isSaving;

  function swapWallets() {
    if (!source || !destination || isPayment) return;
    setSourceId(destination.id);
    setDestinationId(source.id);
    setSaveError(undefined);
  }

  /** Wraps a setter so changing a field clears the last save error. */
  function change<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setSaveError(undefined);
    };
  }

  function changeType(next: AddType) {
    if (next === type) return;
    setType(next);
    setCategoryId(null);
    setSubcategoryId(null);
    setSaveError(undefined);
  }

  /** A subcategory belongs to one category, so another one starts without. */
  function changeCategory(next: string) {
    if (next === categoryId) return;
    setCategoryId(next);
    setSubcategoryId(null);
    setSaveError(undefined);
  }

  async function saveEntry() {
    if (type === "transfer" || !wallet || !categoryId) return;

    const entryDate = resolveEntryDate(date);

    await createEntry({
      id: createId("txn"),
      type,
      amount: centavos,
      walletId: wallet.id,
      categoryId,
      subcategoryId,
      note,
      date: entryDate,
    });
    toast.success({
      title: type === "expense" ? "Expense added" : "Income added",
      description: `${wallet.name}: ${formatCurrency(centavos)}`,
    });
    // It is already saved, so failing to check must not read as a failed save.
    const overBudget =
      type === "expense" &&
      (await isOverBudget({ categoryId, date: entryDate }).catch(() => false));
    react(reactionToEntry({ type, amount: centavos, categoryId, overBudget }));
  }

  async function saveTransfer() {
    if (!source || !destination) return;
    const save = isPayment ? createCardPayment : createTransfer;

    await save({
      id: createId("txn"),
      sourceWalletId: source.id,
      destinationWalletId: destination.id,
      amount: centavos,
      note: note.trim() || null,
      date: resolveEntryDate(date),
    });
    if (isPayment) syncReminders();
    toast.success({
      title: `${isPayment ? "Paid" : "Transferred"} ${formatCurrency(centavos)}`,
      description: `${source.name} → ${destination.name}`,
    });
    react(reactionToTransfer(centavos, destination));
  }

  async function submit() {
    if (!canSubmit || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      await (isTransfer ? saveTransfer() : saveEntry());
      onSaved();
    } catch (reason) {
      isBusy.current = false;
      setIsSaving(false);
      setSaveError(
        reason instanceof TransactionRuleError ||
          reason instanceof InsufficientBalanceError ||
          reason instanceof OverpaymentError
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
    changeCategory,
    subcategoryId,
    changeSubcategory: change(setSubcategoryId),
    walletOptions: options,
    wallet,
    changeWallet: change(setWalletId),
    transfer,
    isPayment,
    changeSource: change(setSourceId),
    changeDestination: change(setDestinationId),
    swapWallets,
    centavos,
    date,
    changeDate: change(setDate),
    note,
    changeNote: change(setNote),
    // Once saving, the balance drops and would wrongly flag the same amount.
    error: isSaving ? undefined : (saveError ?? check.error),
    warning: check.warning,
    canSubmit,
    isSaving,
    submit,
  };
}
