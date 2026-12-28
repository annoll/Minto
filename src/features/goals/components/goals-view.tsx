import type { ComponentProps } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { ProgressRing } from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Text } from "@/components/ui/text";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import { palette } from "@/theme/tokens/colors";
import { getGoalIcon } from "../data/goal-icons";
import { useGoals } from "../hooks/use-goals";
import { getGoalTotals } from "../utils/goal-calculations";

type Goal = NonNullable<ReturnType<typeof useGoals>["goals"]>[number];

function GoalCard({ goal, onPress }: { goal: Goal; onPress: () => void }) {
  const { colors } = useTheme();
  const { icon, color } = getGoalIcon(goal.icon);
  const reached = goal.saved >= goal.targetAmount;
  // Rounded down, so 100% only shows once it is really there.
  const percent = Math.floor((goal.saved / goal.targetAmount) * 100);
  const due = goal.targetDate === null ? "No date" : `By ${formatDate(goal.targetDate)}`;
  const status = reached ? "Reached" : `${percent}%`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${goal.name}, ${formatCurrency(goal.saved)} saved of ${formatCurrency(goal.targetAmount)}, ${status}, ${due}`}
      className="gap-3 rounded-3xl bg-surface p-4"
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-11 w-11 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${color}26` }}
        >
          <Ionicons name={icon as ComponentProps<typeof Ionicons>["name"]} size={22} color={color} />
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-base font-semibold text-text-primary">
            {goal.name}
          </Text>
          <Text className="text-xs text-text-tertiary">{due}</Text>
        </View>
        <Text className={`text-sm font-bold ${reached ? "text-primary" : "text-text-primary"}`}>
          {status}
        </Text>
      </View>

      <ProgressBar
        progress={percent}
        color={color}
        trackColor={colors.surfaceSecondary}
        accessibilityLabel={`${goal.name} progress`}
      />

      <View className="flex-row justify-between gap-3">
        <Text className="text-xs text-text-secondary">
          {formatCurrency(goal.saved)} saved
        </Text>
        <Text className="text-xs text-text-secondary">
          {formatCurrency(goal.targetAmount)}
        </Text>
      </View>
    </PressableScale>
  );
}

type GoalsViewProps = {
  onBack: () => void;
  onAdd: () => void;
  onSelect: (id: string) => void;
};

/** A ring of all the savings over the goals, one under another. */
export function GoalsView({ onBack, onAdd, onSelect }: GoalsViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { goals, error } = useGoals();
  const totals = getGoalTotals(goals ?? []);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 20,
        gap: 12,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <ScreenHeader title="Goals" onBack={onBack} />
        </View>
        <IconButton icon="add" label="Add goal" onPress={onAdd} />
      </View>

      {error ? (
        <EmptyState title="Couldn't load your goals" description={error} />
      ) : !goals ? (
        <LoadingState />
      ) : (
        <>
          <View
            accessible
            accessibilityLabel={`Total saved ${formatCurrency(totals.saved)} of ${formatCurrency(totals.target)}`}
            className="items-center py-4"
          >
            <ProgressRing
              progress={totals.progress}
              color={colors.primary}
              size={232}
              thickness={28}
              filled={false}
              gradient={[palette.green[300], palette.green[600]]}
              glow
            >
              <View className="items-center" style={{ width: 150 }}>
                <Text className="text-xs text-text-secondary">Total saved</Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className="text-2xl font-bold text-text-primary"
                >
                  {formatCurrency(totals.saved)}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className="text-xs text-text-tertiary"
                >
                  of {formatCurrency(totals.target)}
                </Text>
              </View>
            </ProgressRing>
          </View>

          {goals.length ? (
            goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} onPress={() => onSelect(goal.id)} />
            ))
          ) : (
            <EmptyState
              plain
              icon="flag-outline"
              title="No goals yet"
              description="Tap + to set your first one."
            />
          )}
        </>
      )}
    </ScrollView>
  );
}
