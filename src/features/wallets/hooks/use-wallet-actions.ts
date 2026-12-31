import { useRef } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import {
  archiveWallet,
  deleteWallet,
  restoreWallet,
  WalletInUseError,
} from "@/features/wallets/services/wallet-service";
import type { Wallet } from "@/features/wallets/types";

/**
 * Archive, restore and delete for one wallet, with the confirmation dialogs.
 * `onDone` runs after the change is saved. `onUndone` runs after an archive is
 * undone from the toast, which can be after the caller has closed.
 */
export function useWalletActions(wallet: Wallet, onDone: () => void, onUndone: () => void) {
  const toast = useToast();
  // Stops a second tap from running the action twice.
  const isBusy = useRef(false);

  async function run(
    action: () => Promise<unknown>,
    successTitle: string,
    failureTitle: string,
    undo?: () => void,
  ) {
    if (isBusy.current) return;
    isBusy.current = true;

    try {
      await action();
      toast.success({
        title: successTitle,
        description: wallet.name,
        ...(undo ? { action: { label: "Undo", onPress: undo }, duration: 5000 } : {}),
      });
      onDone();
    } catch (reason) {
      isBusy.current = false;

      if (reason instanceof WalletInUseError) {
        Alert.alert("Can't delete this wallet", reason.message);
        return;
      }

      Alert.alert(failureTitle, "Please try again.");
    }
  }

  async function undoArchive() {
    try {
      await restoreWallet(wallet.id);
      toast.success({ title: "Wallet restored", description: wallet.name });
      onUndone();
    } catch {
      toast.error({
        title: "Couldn't undo",
        description: "Tap Undo to bring it back.",
      });
    }
  }

  function confirmArchive() {
    Alert.alert(
      `Archive ${wallet.name}?`,
      "It will be hidden from your wallets. Only Undo, right after, brings it back for now.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          onPress: () =>
            run(
              () => archiveWallet(wallet.id),
              "Wallet archived",
              "Couldn't archive this wallet",
              undoArchive,
            ),
        },
      ],
      { cancelable: true },
    );
  }

  function confirmDelete() {
    Alert.alert(
      `Delete ${wallet.name}?`,
      "This removes the wallet for good and can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            run(
              () => deleteWallet(wallet.id),
              "Wallet deleted",
              "Couldn't delete this wallet",
            ),
        },
      ],
      { cancelable: true },
    );
  }

  function restore() {
    run(
      () => restoreWallet(wallet.id),
      "Wallet restored",
      "Couldn't restore this wallet",
    );
  }

  return { confirmArchive, confirmDelete, restore };
}
