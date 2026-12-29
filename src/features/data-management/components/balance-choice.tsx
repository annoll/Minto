import type { ReactNode } from "react";
import { View } from "react-native";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";

export type BalanceMode = "keep" | "update";

type ChoiceProps = { label: string; help?: string; children: ReactNode };

/** A labelled control with a line explaining the current choice. */
export function Choice({ label, help, children }: ChoiceProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-text-secondary">{label}</Text>
      {children}
      {help ? <Text className="text-xs leading-5 text-text-tertiary">{help}</Text> : null}
    </View>
  );
}

type BalanceChoiceProps = {
  value: BalanceMode;
  onChange: (value: BalanceMode) => void;
  /** The note on the adjustments that keep the balances. */
  adjustmentName: string;
};

export function BalanceChoice({ value, onChange, adjustmentName }: BalanceChoiceProps) {
  return (
    <Choice
      label="Wallet balances"
      help={
        value === "keep"
          ? `For past records your balances already include. An adjustment named “${adjustmentName}” appears in History.`
          : "The transactions change your balances, as if you were adding them now."
      }
    >
      <SegmentedControl
        accessibilityLabel="Wallet balances"
        value={value}
        onChange={onChange}
        options={[
          { value: "keep", label: "Keep as is" },
          { value: "update", label: "Update" },
        ]}
      />
    </Choice>
  );
}
