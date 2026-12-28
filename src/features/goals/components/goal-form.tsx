import { useState, type ComponentProps } from "react";
import { Keyboard, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { MoneyInput } from "@/components/ui/money-input";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import { formatDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import { getGoalIcon } from "../data/goal-icons";
import { useGoalForm } from "../hooks/use-goal-form";
import { GoalIconSheet } from "./goal-icon-sheet";

type GoalFormProps = {
  /** Left out for a new goal. */
  goalId?: string;
  onClose: () => void;
};

/** Sets a new goal, or changes one. Its money is handled on the details screen. */
export function GoalForm({ goalId, onClose }: GoalFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const form = useGoalForm(goalId, onClose);
  const [isPickingIcon, setIsPickingIcon] = useState(false);
  const { icon, color, label } = getGoalIcon(form.icon);

  const header = (
    <View className="flex-row items-center gap-3 px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-lg font-bold text-text-primary"
      >
        {goalId ? "Edit goal" : "New goal"}
      </Text>
      {/* Keeps the title centered. */}
      <View className="w-11" />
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
        <View className="items-center gap-1">
          <PressableScale
            onPress={() => {
              Keyboard.dismiss();
              setIsPickingIcon(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Icon: ${label}. Change`}
            className="h-20 w-20 items-center justify-center rounded-3xl"
            style={{ backgroundColor: `${color}26` }}
          >
            <Ionicons name={icon as ComponentProps<typeof Ionicons>["name"]} size={40} color={color} />
          </PressableScale>
          <Text className="text-xs text-text-tertiary">Tap to change icon</Text>
        </View>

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

      <GoalIconSheet
        visible={isPickingIcon}
        selected={icon}
        onSelect={(next) => form.change({ icon: next })}
        onClose={() => setIsPickingIcon(false)}
      />
    </View>
  );
}
