import { useRef } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import { deleteTransaction, TransactionRuleError } from "../services/transaction-service";
import type { TransactionDetails } from "../types";
import { getDeleteMessage } from "../utils/transaction-details";

/** Asks first, then deletes. `onDeleted` runs after the change is saved. */
export function useDeleteTransaction(onDeleted: () => void) {
  const toast = useToast();
  // Stops a second tap from running it twice.
  const isBusy = useRef(false);

  async function run(id: string) {
    if (isBusy.current) return;
    isBusy.current = true;

    try {
      await deleteTransaction(id);
      toast.success({ title: "Transaction deleted" });
      onDeleted();
    } catch (reason) {
      isBusy.current = false;
      Alert.alert(
        "Can't delete this transaction",
        reason instanceof TransactionRuleError ? reason.message : "Please try again.",
      );
    }
  }

  return function confirmDelete(transaction: TransactionDetails) {
    Alert.alert(
      "Delete this transaction?",
      getDeleteMessage(transaction),
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => run(transaction.id) },
      ],
      { cancelable: true },
    );
  };
}
