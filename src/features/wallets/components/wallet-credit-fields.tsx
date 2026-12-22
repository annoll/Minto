import { View } from "react-native";
import {
  Input,
  MoneyInput,
  SegmentedControl,
  Text,
  type SegmentedOption,
} from "@/components/ui";
import type { WalletFormErrors, FormCreditSubtype } from "@/features/wallets/utils/wallet-form-schema";

const SUBTYPE_OPTIONS: SegmentedOption<FormCreditSubtype>[] = [
  { value: "credit_card", label: "Credit card" },
  { value: "bnpl", label: "BNPL / PayLater" },
];

type WalletCreditFieldsProps = {
  subtype: FormCreditSubtype | null;
  limit: string;
  billingDay: string;
  dueDay: string;
  errors: WalletFormErrors;
  onSubtypeChange: (subtype: FormCreditSubtype) => void;
  onLimitChange: (value: string) => void;
  onBillingDayChange: (value: string) => void;
  onDueDayChange: (value: string) => void;
};

/** The extra fields a credit wallet needs. Shown only when the type is Credit. */
export function WalletCreditFields({
  subtype,
  limit,
  billingDay,
  dueDay,
  errors,
  onSubtypeChange,
  onLimitChange,
  onBillingDayChange,
  onDueDayChange,
}: WalletCreditFieldsProps) {
  return (
    <View className="gap-5">
      <View className="gap-2">
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Credit type
        </Text>

        <SegmentedControl
          accessibilityLabel="Credit type"
          options={SUBTYPE_OPTIONS}
          value={subtype ?? "credit_card"}
          onChange={onSubtypeChange}
        />

        {errors.creditSubtype ? (
          <Text className="text-xs text-expense">{errors.creditSubtype}</Text>
        ) : null}
      </View>

      <MoneyInput
        tone="background"
        label="Credit limit (optional)"
        value={limit}
        onChangeText={onLimitChange}
        placeholder="0.00"
        error={errors.creditLimit}
      />

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input
            tone="background"
            label="Billing day"
            value={billingDay}
            onChangeText={onBillingDayChange}
            placeholder="e.g. 15"
            keyboardType="number-pad"
            maxLength={2}
            helperText="Day of the month"
            error={errors.billingDay}
          />
        </View>

        <View className="flex-1">
          <Input
            tone="background"
            label="Due day"
            value={dueDay}
            onChangeText={onDueDayChange}
            placeholder="e.g. 5"
            keyboardType="number-pad"
            maxLength={2}
            helperText="Day of the month"
            error={errors.dueDay}
          />
        </View>
      </View>
    </View>
  );
}
