import { useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Text } from "@/components/ui/text";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import type { Wallet } from "@/features/wallets/types";
import { formatCurrency } from "@/lib/utils/format-currency";
import type { GoalEntryType } from "../hooks/use-goal-details";

type GoalEntrySheetProps = {
  /** What is being added, or null while the sheet is closed. */
  type: GoalEntryType | null;
  saved: number;
  /** The linked wallet, if the goal has one. */
  wallet?: Wallet;
  isSaving: boolean;
  onSubmit: (type: GoalEntryType, amount: number) => Promise<string | undefined>;
  onClose: () => void;
};

/** Asks how much to add to a goal, or to take out of it. */
export function GoalEntrySheet(props: GoalEntrySheetProps) {
  const { type, saved, wallet, isSaving, onSubmit, onClose } = props;
  const [input, setInput] = useState("");
  const [failure, setFailure] = useState<string>();
  // Kept while the sheet slides away.
  const [shown, setShown] = useState<GoalEntryType>("contribution");

  if (type && type !== shown) setShown(type);

  const isAdding = shown === "contribution";
  const amount = parseMoneyToCentavos(input) ?? 0;
  const short = isAdding
    ? wallet && amount > wallet.balance
      ? `Not enough money in ${wallet.name}.`
      : undefined
    : amount > saved
      ? `Only ${formatCurrency(saved)} is saved.`
      : undefined;
  const helper = !isAdding
    ? `${wallet ? `Goes back to ${wallet.name}. ` : ""}Saved: ${formatCurrency(saved)}`
    : wallet
      ? `From ${wallet.name}: ${formatCurrency(wallet.balance)} available`
      : "Only recorded in this goal. No wallet changes.";

  function close() {
    setInput("");
    setFailure(undefined);
    onClose();
  }

  async function submit() {
    const message = await onSubmit(shown, amount);

    if (message) setFailure(message);
    else close();
  }

  return (
    <BottomSheet visible={type !== null} onClose={close}>
      <View className="gap-3">
        <Text className="text-lg font-bold text-text-primary">
          {isAdding ? "Add money" : "Withdraw"}
        </Text>
        <MoneyInput
          tone="background"
          label="Amount"
          value={input}
          onChangeText={(value) => {
            setInput(value);
            setFailure(undefined);
          }}
          placeholder="0.00"
          editable={!isSaving}
          error={short ?? failure}
          helperText={helper}
        />
        <Button
          title={isAdding ? "Add money" : "Withdraw"}
          pill
          disabled={amount <= 0 || !!short}
          loading={isSaving}
          onPress={submit}
        />
      </View>
    </BottomSheet>
  );
}
