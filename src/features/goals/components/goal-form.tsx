import { useState, type ComponentProps } from "react";
import { ScrollView, Switch, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterChip } from "@/components/ui/filter-chip";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { MoneyInput } from "@/components/ui/money-input";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate, formatShortDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import { palette } from "@/theme/tokens/colors";
import { GOAL_ICONS } from "../data/goal-icons";
import { useGoalForm, type GoalEntryType } from "../hooks/use-goal-form";
import { GoalEntrySheet } from "./goal-entry-sheet";

const ICON_GAP = 8;

type GoalFormProps = {
  /** Left out for a new goal. */
  goalId?: string;
  onClose: () => void;
};

/** Sets a new goal, or shows one to edit it and move money in and out. */
export function GoalForm({ goalId, onClose }: GoalFormProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const form = useGoalForm(goalId, onClose);
  const [entryType, setEntryType] = useState<GoalEntryType | null>(null);
  // Five to a row, inside the screen's padding.
  const iconWidth = Math.floor((width - 40 - ICON_GAP * 4) / 5);

  const header = (
    <View className="flex-row items-center gap-3 px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-lg font-bold text-text-primary"
      >
        {goalId ? "Goal" : "New goal"}
      </Text>
      {form.goal ? (
        <IconButton
          icon="trash"
          label="Delete goal"
          tone="danger"
          disabled={form.isSaving}
          onPress={form.confirmDelete}
        />
      ) : (
        // Keeps the title centered.
        <View className="w-11" />
      )}
    </View>
  );

  if (!form.isReady) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
        {header}
        {form.error ? (
          <EmptyState title="Couldn't load your goal" description={form.error} />
        ) : form.goal === null ? (
          <EmptyState title="Goal not found" description="It may have been deleted." />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  function pickDate() {
    DateTimePickerAndroid.open({
      mode: "date",
      value: form.targetDate === null ? new Date() : new Date(form.targetDate),
      minimumDate: new Date(),
      onValueChange: (_event, day) => form.change({ targetDate: day.getTime() }),
    });
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      {header}

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 16, padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {form.goal ? (
          <View className="items-center gap-3 rounded-3xl bg-surface p-4">
            <View className="items-center">
              <Text className="text-xs text-text-secondary">Saved</Text>
              <Text className="text-3xl font-bold text-text-primary">
                {formatCurrency(form.saved)}
              </Text>
            </View>
            <View className="flex-row gap-3">
              <Button
                title="Add money"
                pill
                className="flex-1"
                disabled={form.isSaving || form.isLinkChanged}
                onPress={() => setEntryType("contribution")}
              />
              <Button
                title="Withdraw"
                variant="outline"
                pill
                className="flex-1"
                disabled={form.isSaving || form.isLinkChanged || form.saved === 0}
                onPress={() => setEntryType("withdrawal")}
              />
            </View>
            {form.isLinkChanged ? (
              <Text className="text-xs text-text-secondary">
                Save the wallet change first.
              </Text>
            ) : null}
          </View>
        ) : null}

        <Input
          label="Name"
          value={form.name}
          onChangeText={(name) => form.change({ name })}
          placeholder="What are you saving for?"
          maxLength={40}
        />

        <MoneyInput
          label="Target amount"
          value={form.target}
          onChangeText={(target) => form.change({ target })}
          placeholder="0.00"
        />

        <View className="flex-row items-center gap-2">
          <PressableScale
            onPress={pickDate}
            accessibilityRole="button"
            className="h-12 flex-1 flex-row items-center gap-2 rounded-xl border border-border bg-surface px-4"
          >
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text
              className={`text-base ${form.targetDate === null ? "text-text-tertiary" : "text-text-primary"}`}
            >
              {form.targetDate === null ? "Target date (optional)" : formatDate(form.targetDate)}
            </Text>
          </PressableScale>
          {form.targetDate !== null ? (
            <IconButton
              icon="close"
              label="Clear target date"
              onPress={() => form.change({ targetDate: null })}
            />
          ) : null}
        </View>

        <View className="gap-3 rounded-2xl bg-surface p-4">
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-text-primary">Link to wallet</Text>
              <Text className="text-xs text-text-secondary">
                {form.saved > 0
                  ? "Withdraw everything to change this"
                  : "Money you add comes out of the wallet"}
              </Text>
            </View>
            <Switch
              accessibilityLabel="Link to wallet"
              value={form.linked}
              onValueChange={(linked) => form.change({ linked })}
              disabled={form.saved > 0 || form.isSaving}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={palette.neutral[0]}
            />
          </View>

          {!form.linked ? null : form.saved > 0 ? (
            <Text className="text-sm text-text-primary">{form.savedWallet?.name}</Text>
          ) : form.walletOptions.length ? (
            <View className="flex-row flex-wrap gap-2">
              {form.walletOptions.map((wallet) => (
                <FilterChip
                  key={wallet.id}
                  label={wallet.name}
                  selected={wallet.id === form.walletId}
                  onPress={() => form.change({ walletId: wallet.id })}
                />
              ))}
            </View>
          ) : (
            <Text className="text-xs text-text-secondary">
              Add a wallet first. Credit cards can't be linked.
            </Text>
          )}
        </View>

        <View className="flex-row flex-wrap" style={{ gap: ICON_GAP }}>
          {GOAL_ICONS.map((option) => {
            const selected = option.icon === form.icon;

            return (
              <PressableScale
                key={option.icon}
                onPress={() => form.change({ icon: option.icon })}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected }}
                className="h-12 items-center justify-center rounded-2xl"
                style={{
                  width: iconWidth,
                  backgroundColor: `${option.color}26`,
                  borderWidth: 2,
                  borderColor: selected ? option.color : "transparent",
                }}
              >
                <Ionicons
                  name={option.icon as ComponentProps<typeof Ionicons>["name"]}
                  size={22}
                  color={option.color}
                />
              </PressableScale>
            );
          })}
        </View>

        {form.goal?.entries.length ? (
          <View className="gap-1">
            <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              History
            </Text>
            {form.goal.entries.map((entry) => {
              const added = entry.type === "contribution";

              return (
                <View key={entry.id} className="flex-row items-center gap-3">
                  <Text className="flex-1 text-sm text-text-primary">
                    {added ? "Added" : "Withdrew"} · {formatShortDate(entry.date)}
                  </Text>
                  <Text className={`text-sm font-semibold ${added ? "text-income" : "text-expense"}`}>
                    {added ? "+" : "−"}
                    {formatCurrency(entry.amount)}
                  </Text>
                  <IconButton
                    icon="trash"
                    label={`Delete ${added ? "added" : "withdrawn"} ${formatCurrency(entry.amount)}`}
                    disabled={form.isSaving}
                    onPress={() => form.confirmDeleteEntry(entry)}
                  />
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>

      <View className="gap-2 px-5 pt-2" style={{ paddingBottom: insets.bottom + 12 }}>
        <EntryMessage error={form.error} />
        <Button
          title="Save goal"
          size="lg"
          className="rounded-2xl"
          disabled={!form.canSubmit}
          loading={form.isSaving}
          onPress={form.submit}
        />
      </View>

      <GoalEntrySheet
        type={entryType}
        saved={form.saved}
        wallet={form.savedWallet}
        isSaving={form.isSaving}
        onSubmit={form.addEntry}
        onClose={() => setEntryType(null)}
      />
    </View>
  );
}
