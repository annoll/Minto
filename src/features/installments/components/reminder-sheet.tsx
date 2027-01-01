import { useState } from "react";
import { Linking, Switch, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";
import { useReminderStore } from "../reminder-store";
import { askReminderPermission, syncReminders } from "../services/reminder-scheduler";

const OPTIONS = [
  { key: "before", label: "3 days before the due date" },
  { key: "onDue", label: "On the due date" },
  { key: "overdue", label: "When it becomes overdue" },
] as const;

export function ReminderSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const settings = useReminderStore();
  const [blocked, setBlocked] = useState(false);

  async function change(changes: Parameters<typeof settings.change>[0]) {
    settings.change(changes);
    if (!Object.values(changes)[0]) return;

    const allowed = await askReminderPermission();
    setBlocked(!allowed);
    if (allowed) syncReminders();
  }

  const row = (label: string, value: boolean, onValueChange: (on: boolean) => void) => (
    <View key={label} className="min-h-12 flex-row items-center justify-between gap-3">
      <Text className="flex-1 text-base text-text-primary">{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.primary, false: colors.borderStrong }}
        thumbColor="#FFFFFF"
      />
    </View>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-2">
        <Text className="text-xl font-bold text-text-primary">Reminders</Text>
        {row("Installment reminders", settings.enabled, (enabled) => change({ enabled }))}
        {settings.enabled
          ? OPTIONS.map((option) =>
              row(option.label, settings[option.key], (on) => change({ [option.key]: on })),
            )
          : null}
        <Text className="text-xs text-text-tertiary">Sent around 9:00 AM on this phone.</Text>
        {blocked ? (
          <>
            <Text className="text-sm text-expense">
              Notifications are off for this app in your phone settings.
            </Text>
            <Button title="Open phone settings" variant="outline" onPress={() => Linking.openSettings()} />
          </>
        ) : null}
      </View>
    </BottomSheet>
  );
}
