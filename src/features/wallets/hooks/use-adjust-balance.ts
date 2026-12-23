import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { adjustBalance } from "@/features/wallets/services/wallet-service";
import type { Wallet } from "@/features/wallets/types";
import { checkNewBalance } from "@/features/wallets/utils/adjust-balance";
import { createId, formatCurrency } from "@/lib/utils";

/** The "new balance" field and saving it. `onDone` runs after it is saved. */
export function useAdjustBalance(wallet: Wallet, onDone: () => void) {
  const toast = useToast();
  const [input, setInput] = useState("");
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);
  const { balance, error } = checkNewBalance(input, wallet.balance);

  function changeBalance(value: string) {
    setInput(value);
    setSaveError(undefined);
  }

  async function submit() {
    if (balance === null || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      await adjustBalance({ id: createId("txn"), walletId: wallet.id, balance });
      toast.success({
        title: "Balance updated",
        description: `${wallet.name}: ${formatCurrency(balance)}`,
      });
      onDone();
    } catch {
      isBusy.current = false;
      setIsSaving(false);
      // Shown in the sheet, because a toast would be hidden behind it.
      setSaveError("Couldn't save. Please try again.");
    }
  }

  return {
    input,
    changeBalance,
    /** How much the balance would go up or down, in centavos. */
    difference: balance === null ? null : balance - wallet.balance,
    error: saveError ?? error,
    canSubmit: balance !== null,
    isSaving,
    submit,
  };
}
