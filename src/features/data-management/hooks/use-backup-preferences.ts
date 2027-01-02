import { useReminderStore } from "@/features/installments/reminder-store";
import { useOutfitStore } from "@/features/mascot/outfit-store";
import { useNameStore } from "@/features/profile/name-store";
import { useTheme } from "@/theme/theme-provider";
import type { BackupPreferences } from "../utils/backup-json";

/** Reads the settings a backup keeps, and puts restored ones back. */
export function useBackupPreferences() {
  const { preference, accent, setPreference, setAccent } = useTheme();

  function read(): BackupPreferences {
    const wearing = useOutfitStore.getState().wearing;
    const { enabled, before, onDue, overdue } = useReminderStore.getState();

    return {
      name: useNameStore.getState().name,
      theme: preference,
      accent,
      reminders: { enabled, before, onDue, overdue },
      // Taken-off slots are left out.
      outfit: Object.fromEntries(Object.entries(wearing).filter(([, id]) => id)),
    };
  }

  /** A setting the backup doesn't have stays as it is. */
  function apply({ name, theme, accent, outfit, reminders }: BackupPreferences) {
    if (name !== undefined) useNameStore.getState().setName(name);
    if (theme) setPreference(theme);
    if (accent) setAccent(accent);
    if (outfit) useOutfitStore.setState({ wearing: outfit });
    if (reminders) useReminderStore.getState().change(reminders);
  }

  return { read, apply };
}
