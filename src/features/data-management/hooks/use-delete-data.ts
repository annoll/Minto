import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { useToast } from "@/components/ui/toast";
import { syncReminders } from "@/features/installments/services/reminder-scheduler";
import { deleteFinancialData, getDataSummary, type DataSummary } from "../services/data-service";
import { clearSharedFiles } from "../services/files";
import { useBusyTask } from "./use-busy-task";

/** Typed to unlock the button, so it can't happen by accident. */
export const CONFIRM_WORD = "DELETE";

export function useDeleteData(onDeleted: () => void) {
  const toast = useToast();
  const { busy, run } = useBusyTask<"delete">();
  const [summary, setSummary] = useState<DataSummary>();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const isUnlocked = typed.trim().toUpperCase() === CONFIRM_WORD;

  useFocusEffect(
    useCallback(() => {
      try {
        setSummary(getDataSummary());
      } catch {
        setError("Your data couldn't be read.");
      }
    }, []),
  );

  function remove() {
    return run("delete", async () => {
      try {
        await deleteFinancialData();
      } catch {
        setError("Deleting failed. Nothing was removed.");
        return;
      }

      syncReminders();

      // The data is already gone. This only removes copies made for sharing.
      try {
        clearSharedFiles();
      } catch {}

      toast.success({ title: "All data deleted" });
      onDeleted();
    });
  }

  function confirmDelete() {
    if (!isUnlocked) return;

    Alert.alert(
      "Delete all data?",
      "Your wallets, transactions, budgets and goals will be gone for good.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: remove },
      ],
    );
  }

  return { busy, summary, typed, setTyped, isUnlocked, error, confirmDelete };
}
