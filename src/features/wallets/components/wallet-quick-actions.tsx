import { useState } from "react";
import { Alert, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import type { Wallet } from "@/features/wallets/types";
import { AdjustBalanceForm } from "./adjust-balance-form";
import { TransferForm } from "./transfer-form";

// Card payments aren't built yet.
function showComingSoon(feature: string) {
  Alert.alert(feature, "This isn't available yet. It's coming soon.");
}

type WalletQuickActionsProps = {
  wallet: Wallet;
  /** Every wallet, to choose a transfer destination from. */
  wallets: Wallet[];
  /** Runs after an action changes wallet balances. */
  onChanged: () => void;
};

/** Shortcuts under the balance: credit wallets get paid, the rest move money. */
export function WalletQuickActions({ wallet, wallets, onChanged }: WalletQuickActionsProps) {
  const [isTransferring, setIsTransferring] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const closeAdjust = () => setIsAdjusting(false);

  return (
    <View className="mt-3 flex-row flex-wrap gap-2">
      {wallet.type !== "credit" ? (
        <>
          <Button
            title="Transfer"
            icon="swap-horizontal"
            size="sm"
            pill
            onPress={() => setIsTransferring(true)}
          />
          <Button
            title="Adjust"
            variant="secondary"
            size="sm"
            pill
            onPress={() => setIsAdjusting(true)}
          />
        </>
      ) : (
        <Button
          title="Pay card"
          icon="card"
          size="sm"
          pill
          onPress={() => showComingSoon("Pay card")}
        />
      )}

      <BottomSheet visible={isTransferring} onClose={() => setIsTransferring(false)}>
        <TransferForm
          source={wallet}
          wallets={wallets}
          onDone={() => {
            setIsTransferring(false);
            onChanged();
          }}
        />
      </BottomSheet>

      <BottomSheet visible={isAdjusting} onClose={closeAdjust}>
        <AdjustBalanceForm onClose={closeAdjust} />
      </BottomSheet>
    </View>
  );
}
