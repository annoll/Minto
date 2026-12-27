import { Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Divider } from "@/components/ui/divider";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import { AmountDisplay } from "@/features/transactions/components/amount-display";
import { EntryFormLayout } from "@/features/transactions/components/entry-form-layout";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import { palette } from "@/theme/tokens/colors";
import { useBudgetForm } from "../hooks/use-budget-form";

const PERIODS = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
] as const;

type BudgetFormProps = {
  categoryId: string;
  onClose: () => void;
};

/** The set budget screen of one category. */
export function BudgetForm({ categoryId, onClose }: BudgetFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const form = useBudgetForm(categoryId, onClose);

  const header = (
    <View className="flex-row items-center gap-3 px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-lg font-bold text-text-primary"
      >
        Set budget
      </Text>
      {form.hasBudget ? (
        <IconButton
          icon="trash"
          label="Remove budget"
          tone="danger"
          disabled={form.isSaving}
          onPress={form.confirmRemove}
        />
      ) : (
        // Keeps the title centered.
        <View className="w-11" />
      )}
    </View>
  );

  if (!form.category) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
        {header}
        {form.error ? (
          <EmptyState title="Couldn't load budgets" description={form.error} />
        ) : form.isLoaded ? (
          <EmptyState title="Category not found" description="It may have been removed." />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  const sinceLabel = form.since === null ? "today" : formatShortDate(form.since);
  const startOptions = [
    { value: "period", label: `Start of ${form.period}` },
    { value: "later", label: form.since === null ? "Today" : sinceLabel },
  ] as const;

  return (
    <EntryFormLayout
      header={header}
      amount={form.amount}
      onChangeAmount={form.changeAmount}
      disabled={!form.isReady || form.isSaving}
      actions={
        <Button
          title="Save budget"
          size="lg"
          className="rounded-2xl"
          disabled={!form.canSubmit}
          loading={form.isSaving}
          onPress={form.submit}
        />
      }
    >
      <View className="flex-1 items-center justify-center gap-2">
        <View className="flex-row items-center gap-2">
          <CategoryIcon icon={form.category.icon} color={form.category.color} size="sm" />
          <Text className="text-base font-semibold text-text-primary">
            {form.category.name}
          </Text>
        </View>
        <AmountDisplay value={form.amount} />
        <Text className="text-sm text-text-secondary">
          {formatCurrency(form.spent)} spent{" "}
          {form.countFrom === "later" ? `since ${sinceLabel}` : `this ${form.period}`}
        </Text>
        <EntryMessage error={form.error} />
      </View>

      <View className="px-5">
        <SegmentedControl
          accessibilityLabel="Budget period"
          options={PERIODS}
          value={form.period}
          onChange={form.changePeriod}
        />
      </View>

      <View className="mx-5 gap-3 rounded-2xl bg-surface p-4">
        <View className="gap-2">
          <Text className="text-sm font-semibold text-text-primary">
            Start counting from
          </Text>
          <SegmentedControl
            size="sm"
            accessibilityLabel="Start counting from"
            options={startOptions}
            value={form.countFrom}
            onChange={form.changeCountFrom}
          />
        </View>

        <Divider />

        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text className="text-sm font-semibold text-text-primary">
              Repeat every {form.period}
            </Text>
            <Text className="text-xs text-text-secondary">
              {form.repeats
                ? `Also used in the ${form.period}s after this one`
                : `Only for this ${form.period}`}
            </Text>
          </View>
          <Switch
            accessibilityLabel={`Repeat every ${form.period}`}
            value={form.repeats}
            onValueChange={form.changeRepeats}
            disabled={!form.isReady || form.isSaving}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor={palette.neutral[0]}
          />
        </View>
      </View>
    </EntryFormLayout>
  );
}
