import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Text } from "@/components/ui/text";
import { useAdjustBalance } from "@/features/wallets/hooks/use-adjust-balance";
import type { Wallet } from "@/features/wallets/types";
import { formatCurrency } from "@/lib/utils";

type AdjustBalanceFormProps = {
  wallet: Wallet;
  /** Runs after the new balance is saved. */
  onDone: () => void;
};

/** Content of the adjust balance sheet. */
export function AdjustBalanceForm({ wallet, onDone }: AdjustBalanceFormProps) {
  const { input, changeBalance, difference, error, canSubmit, isSaving, submit } =
    useAdjustBalance(wallet, onDone);

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">Adjust balance</Text>
        <Text className="text-sm text-text-secondary">
          Enter what {wallet.name} really holds. This isn't counted as income or
          expense.
        </Text>
      </View>

      <MoneyInput
        tone="background"
        label="New balance"
        value={input}
        onChangeText={changeBalance}
        placeholder="0.00"
        editable={!isSaving}
        // Once saved, the old difference no longer means anything.
        error={isSaving ? undefined : error}
        helperText={
          difference === null || isSaving
            ? `Current: ${formatCurrency(wallet.balance)}`
            : `Current: ${formatCurrency(wallet.balance)} · Change: ${
                difference > 0 ? "+" : ""
              }${formatCurrency(difference)}`
        }
      />

      <Button
        title="Save balance"
        pill
        disabled={!canSubmit}
        loading={isSaving}
        onPress={submit}
      />
    </View>
  );
}
