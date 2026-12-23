import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Text } from "@/components/ui/text";

/**
 * Content of the adjust balance sheet. Saving an adjustment isn't built yet,
 * so this only previews the layout.
 */
export function AdjustBalanceForm({ onClose }: { onClose: () => void }) {
  const [amount, setAmount] = useState("");

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">Adjust balance</Text>
        <Text className="text-sm text-text-secondary">
          Preview only. Saving isn't available yet.
        </Text>
      </View>

      <MoneyInput
        tone="background"
        label="New balance"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
      />

      <Button title="Close" variant="secondary" pill onPress={onClose} />
    </View>
  );
}
