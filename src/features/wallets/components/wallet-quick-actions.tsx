import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import type { Wallet } from "@/features/wallets/types";

// Transfers, adjustments and card payments aren't built yet.
function showComingSoon(feature: string) {
  Alert.alert(feature, "This isn't available yet. It's coming soon.");
}

/** Shortcuts under the balance. Only debit and credit wallets have any. */
export function WalletQuickActions({ type }: { type: Wallet["type"] }) {
  if (type !== "debit" && type !== "credit") return null;

  return (
    <View className="mt-3 flex-row flex-wrap gap-2">
      {type === "debit" ? (
        <>
          <Button
            title="Transfer"
            icon="swap-horizontal"
            size="sm"
            pill
            onPress={() => showComingSoon("Transfer")}
          />
          <Button
            title="Adjust"
            variant="secondary"
            size="sm"
            pill
            onPress={() => showComingSoon("Adjust balance")}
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
    </View>
  );
}
