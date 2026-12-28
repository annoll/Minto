import { useState, type ComponentProps } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Text } from "@/components/ui/text";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate, formatShortDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import { getGoalIcon } from "../data/goal-icons";
import { useGoalDetails, type GoalEntryType } from "../hooks/use-goal-details";
import { GoalCelebration } from "./goal-celebration";
import { GoalEntrySheet } from "./goal-entry-sheet";

type GoalDetailsProps = {
  goalId: string;
  onBack: () => void;
  onEdit: () => void;
};

/** How far one goal has come, money in and out, and its history. */
export function GoalDetails({ goalId, onBack, onEdit }: GoalDetailsProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const details = useGoalDetails(goalId, onBack);
  const [entryType, setEntryType] = useState<GoalEntryType | null>(null);
  const { goal } = details;

  if (!goal || !details.isReady) {
    return (
      <View className="flex-1 bg-background px-5" style={{ paddingTop: insets.top + 12 }}>
        <ScreenHeader title="Goal" onBack={onBack} />
        {details.loadError ? (
          <EmptyState title="Couldn't load your goal" description={details.loadError} />
        ) : goal === null ? (
          <EmptyState title="Goal not found" description="It may have been deleted." />
        ) : (
          <LoadingState />
        )}
      </View>
    );
  }

  const { icon, color } = getGoalIcon(goal.icon);
  // Rounded down, so 100% only shows once it is really there.
  const percent = Math.floor((goal.saved / goal.targetAmount) * 100);
  const status = goal.saved >= goal.targetAmount ? "Reached" : `${percent}%`;
  const due = goal.targetDate === null ? "No date" : `By ${formatDate(goal.targetDate)}`;
  const source = details.wallet ? `From ${details.wallet.name}` : "Not linked to a wallet";

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 20,
          gap: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <ScreenHeader title={goal.name} onBack={onBack} />
          </View>
          <IconButton icon="pencil" label="Edit goal" onPress={onEdit} />
          <IconButton
            icon="trash"
            label="Delete goal"
            tone="danger"
            disabled={details.isSaving}
            onPress={details.confirmDelete}
          />
        </View>

        <View className="items-center gap-2">
          <View
            className="h-20 w-20 items-center justify-center rounded-3xl"
            style={{ backgroundColor: `${color}26` }}
          >
            <Ionicons name={icon as ComponentProps<typeof Ionicons>["name"]} size={40} color={color} />
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-4xl font-bold text-text-primary"
          >
            {formatCurrency(goal.saved)}
          </Text>
          <Text className="text-sm text-text-secondary">
            of {formatCurrency(goal.targetAmount)} · {status}
          </Text>
          <ProgressBar
            progress={percent}
            color={color}
            trackColor={colors.surfaceSecondary}
            accessibilityLabel={`${goal.name} progress`}
          />
          <Text className="text-xs text-text-tertiary">
            {due} · {source}
          </Text>
        </View>

        <View className="gap-2">
          <View className="flex-row gap-3">
            <Button
              title="Add money"
              pill
              className="flex-1"
              disabled={details.isSaving}
              onPress={() => setEntryType("contribution")}
            />
            <Button
              title="Withdraw"
              variant="outline"
              pill
              className="flex-1"
              disabled={details.isSaving || goal.saved === 0}
              onPress={() => setEntryType("withdrawal")}
            />
          </View>
          <EntryMessage error={details.error} />
        </View>

        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            History
          </Text>
          {goal.entries.length ? (
            goal.entries.map((entry) => {
              const added = entry.type === "contribution";

              return (
                <View key={entry.id} className="flex-row items-center gap-3">
                  <Text className="flex-1 text-sm text-text-primary">
                    {added ? "Added" : "Withdrew"} · {formatShortDate(entry.date)}
                  </Text>
                  <Text
                    className={`text-sm font-semibold ${added ? "text-income" : "text-expense"}`}
                  >
                    {added ? "+" : "−"}
                    {formatCurrency(entry.amount)}
                  </Text>
                  <IconButton
                    icon="trash"
                    label={`Delete ${added ? "added" : "withdrawn"} ${formatCurrency(entry.amount)}`}
                    disabled={details.isSaving}
                    onPress={() => details.confirmDeleteEntry(entry)}
                  />
                </View>
              );
            })
          ) : (
            <Text className="py-2 text-sm text-text-tertiary">Nothing added yet.</Text>
          )}
        </View>
      </ScrollView>

      <GoalEntrySheet
        type={entryType}
        saved={goal.saved}
        wallet={details.wallet}
        isSaving={details.isSaving}
        onSubmit={details.addEntry}
        onClose={() => setEntryType(null)}
      />
      <GoalCelebration
        visible={details.isCelebrating}
        name={goal.name}
        saved={goal.saved}
        onClose={details.endCelebration}
      />
    </View>
  );
}
