import { useEffect, useState, type ComponentProps } from "react";
import { Keyboard, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { AmountDisplay } from "@/features/transactions/components/amount-display";
import { EntryFormLayout } from "@/features/transactions/components/entry-form-layout";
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

/**
 * Sets a new goal, or changes one. The keypad types the target; the money saved
 * is handled on the details screen.
 */
export function GoalForm({ goalId, onClose }: GoalFormProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  // Tighter on short phones, so the fields stay above the keypad.
  const isShort = useWindowDimensions().height < 720;
  const form = useGoalForm(goalId, onClose);
  const [isPickingIcon, setIsPickingIcon] = useState(false);
  // The name uses the system keyboard, so the keypad gets out of the way.
  const [isTypingName, setIsTypingName] = useState(false);

  useEffect(() => {
    // Focus alone misses a keyboard closed with the back button, or reopened
    // by tapping the still focused field.
    const shown = Keyboard.addListener("keyboardDidShow", () => setIsTypingName(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setIsTypingName(false));

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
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
    Keyboard.dismiss();
    DateTimePickerAndroid.open({
      mode: "date",
      value: form.targetDate === null ? new Date() : new Date(form.targetDate),
      minimumDate: new Date(),
      onValueChange: (_event, day) => form.change({ targetDate: day.getTime() }),
    });
  }

  return (
    <>
      <EntryFormLayout
        header={header}
        amount={form.target}
        onChangeAmount={(target) => form.change({ target })}
        disabled={form.isSaving}
        keypadHidden={isTypingName}
        actions={
          <Button
            title="Save goal"
            size="lg"
            className="rounded-2xl"
            disabled={!form.canSubmit}
            loading={form.isSaving}
            onPress={form.submit}
          />
        }
      >
        <View className={`flex-1 justify-center ${isShort ? "gap-2" : "gap-4"}`}>
          <View className="items-center">
            <PressableScale
              onPress={() => {
                Keyboard.dismiss();
                setIsPickingIcon(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Icon: ${label}. Change`}
              className={`items-center justify-center rounded-3xl ${isShort ? "h-12 w-12" : "h-16 w-16"}`}
              style={{ backgroundColor: `${color}26` }}
            >
              <Ionicons name={icon as ComponentProps<typeof Ionicons>["name"]} size={isShort ? 24 : 32} color={color} />
            </PressableScale>
          </View>

          <View className="items-center">
            <Text className="text-xs text-text-secondary">Target amount</Text>
            <AmountDisplay value={form.target} />
          </View>

          <EntryMessage error={form.error} />

          <View className="gap-3 px-5">
            <Input
              label="Name"
              value={form.name}
              onChangeText={(name) => form.change({ name })}
              placeholder="What are you saving for?"
              maxLength={40}
              // Slides the keypad away as the keyboard comes up.
              onFocus={() => setIsTypingName(true)}
              onBlur={() => setIsTypingName(false)}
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
          </View>
        </View>
      </EntryFormLayout>

      <GoalIconSheet
        visible={isPickingIcon}
        selected={icon}
        onSelect={(next) => form.change({ icon: next })}
        onClose={() => setIsPickingIcon(false)}
      />
    </>
  );
}
