import { useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { NumericKeypad } from "@/components/ui/numeric-keypad";
import { Text } from "@/components/ui/text";
import { AmountDisplay } from "@/features/transactions/components/amount-display";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { formatCurrency } from "@/lib/utils/format-currency";
import type { GoalEntryType } from "../hooks/use-goal-details";

type GoalEntrySheetProps = {
  /** What is being added, or null while the sheet is closed. */
  type: GoalEntryType | null;
  saved: number;
  isSaving: boolean;
  onSubmit: (type: GoalEntryType, amount: number) => Promise<string | undefined>;
  onClose: () => void;
};

/** Asks how much to add to a goal, or to take out of it. */
export function GoalEntrySheet(props: GoalEntrySheetProps) {
  const { type, saved, isSaving, onSubmit, onClose } = props;
  const [input, setInput] = useState("");
  const [failure, setFailure] = useState<string>();
  // Kept while the sheet slides away.
  const [shown, setShown] = useState<GoalEntryType>("contribution");

  if (type && type !== shown) setShown(type);

  const isAdding = shown === "contribution";
  const amount = parseMoneyToCentavos(input) ?? 0;
  const short =
    !isAdding && amount > saved ? `Only ${formatCurrency(saved)} is saved.` : undefined;
  const helper = isAdding
    ? "Only recorded in this goal. No wallet changes."
    : `Saved: ${formatCurrency(saved)}`;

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
        <AmountDisplay value={input} />
        {short || failure ? (
          <EntryMessage error={short ?? failure} />
        ) : (
          <EntryMessage warning={helper} />
        )}
        <NumericKeypad
          tone="background"
          value={input}
          onChange={(value) => {
            setInput(value);
            setFailure(undefined);
          }}
          disabled={isSaving}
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
