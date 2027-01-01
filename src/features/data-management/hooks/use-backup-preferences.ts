import { useOutfitStore } from "@/features/mascot/outfit-store";
import { useNameStore } from "@/features/profile/name-store";
import { useTheme } from "@/theme/theme-provider";
import type { BackupPreferences } from "../utils/backup-json";

/** Reads the settings a backup keeps, and puts restored ones back. */
export function useBackupPreferences() {
  const { preference, accent, setPreference, setAccent } = useTheme();

  function read(): BackupPreferences {
    const wearing = useOutfitStore.getState().wearing;

    return {
      name: useNameStore.getState().name,
      theme: preference,
      accent,
      // Taken-off slots are left out.
      outfit: Object.fromEntries(Object.entries(wearing).filter(([, id]) => id)),
    };
  }

  /** A setting the backup doesn't have stays as it is. */
  function apply({ name, theme, accent, outfit }: BackupPreferences) {
    if (name !== undefined) useNameStore.getState().setName(name);
    if (theme) setPreference(theme);
    if (accent) setAccent(accent);
    if (outfit) useOutfitStore.setState({ wearing: outfit });
  }

  return { read, apply };
}
