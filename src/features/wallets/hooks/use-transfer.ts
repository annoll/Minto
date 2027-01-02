import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useMascotStore } from "@/features/mascot/mascot-store";
import { reactionToTransfer } from "@/features/mascot/utils/reactions";
import { syncReminders } from "@/features/installments/services/reminder-scheduler";
import {
  createCardPayment,
  createTransfer,
  InsufficientBalanceError,
  OverpaymentError,
} from "@/features/wallets/services/transfer-service";
import type { Wallet } from "@/features/wallets/types";
import { getCreditUsage } from "@/features/wallets/utils/credit-usage";
import { checkTransferAmount } from "@/features/wallets/utils/transfer-amount";
import { createId, formatCurrency } from "@/lib/utils";

type UseTransferOptions = {
  source: Wallet;
  destination: Wallet;
  /** Runs after the transfer is saved. */
  onDone: () => void;
};

/**
 * Amount field and saving for money moving between two chosen wallets. It is a
 * card payment when the destination is a credit wallet.
 */
export function useTransfer({ source, destination, onDone }: UseTransferOptions) {
  const toast = useToast();
  const react = useMascotStore((state) => state.react);
  const [input, setInput] = useState("");
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from transferring twice.
  const isBusy = useRef(false);
  const isPayment = destination.type === "credit";
  const owed = isPayment
    ? getCreditUsage(destination.balance, destination.creditLimit).used
    : undefined;
  const { amount, error } = checkTransferAmount(input, source.balance, owed);

  function changeAmount(value: string) {
    setInput(value);
    setSaveError(undefined);
  }

  async function submit() {
    if (amount === null || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      const save = isPayment ? createCardPayment : createTransfer;

      await save({
        id: createId("txn"),
        sourceWalletId: source.id,
        destinationWalletId: destination.id,
        amount,
      });
      toast.success({
        title: `${isPayment ? "Paid" : "Transferred"} ${formatCurrency(amount)}`,
        description: `${source.name} → ${destination.name}`,
      });
      react(reactionToTransfer(amount, destination));
      if (isPayment) syncReminders();
      // Stays "saving" from here on, so the closing sheet can't be used again.
      onDone();
    } catch (reason) {
      isBusy.current = false;
      setIsSaving(false);
      // Shown in the sheet, because a toast would be hidden behind it.
      setSaveError(
        reason instanceof InsufficientBalanceError || reason instanceof OverpaymentError
          ? reason.message
          : "Couldn't save. Please try again.",
      );
    }
  }

  return {
    isPayment,
    owed,
    input,
    changeAmount,
    // Once saving, the balance drops and would wrongly flag the same amount.
    error: isSaving ? undefined : (saveError ?? error),
    canSubmit: amount !== null,
    isSaving,
    submit,
  };
}
