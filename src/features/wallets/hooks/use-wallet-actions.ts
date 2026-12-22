import { useRef } from "react";
import { Alert } from "react-native";
import {
  archiveWallet,
  deleteWallet,
  restoreWallet,
  WalletInUseError,
} from "@/features/wallets/services/wallet-service";
import type { Wallet } from "@/features/wallets/types";

/**
 * Archive, restore and delete for one wallet, with the confirmation dialogs.
 * `onDone` runs after the change is saved.
 */
export function useWalletActions(wallet: Wallet, onDone: () => void) {
  // Stops a second tap from running the action twice.
  const isBusy = useRef(false);

  async function run(action: () => Promise<unknown>, failureTitle: string) {
    if (isBusy.current) return;
    isBusy.current = true;

    try {
      await action();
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

  function confirmArchive() {
    Alert.alert(
      `Archive ${wallet.name}?`,
      "It will be hidden from your wallets. You can restore it from Archived.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          onPress: () => run(() => archiveWallet(wallet.id), "Couldn't archive this wallet"),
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
          onPress: () => run(() => deleteWallet(wallet.id), "Couldn't delete this wallet"),
        },
      ],
      { cancelable: true },
    );
  }

  function restore() {
    run(() => restoreWallet(wallet.id), "Couldn't restore this wallet");
  }

  return { confirmArchive, confirmDelete, restore };
}
