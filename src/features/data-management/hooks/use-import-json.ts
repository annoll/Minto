import { useState } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import { pickFile } from "../services/files";
import { openJsonBackup, type OpenBackup } from "../services/json-backup";
import { errorMessage } from "../utils/error-message";
import { useBackupPreferences } from "./use-backup-preferences";
import { useBusyTask } from "./use-busy-task";

/** Plenty for years of records, and small enough to hold in memory. */
const MAX_BYTES = 30 * 1024 * 1024;

export function useImportJson(onRestored: () => void) {
  const toast = useToast();
  const preferences = useBackupPreferences();
  const { busy, run } = useBusyTask<"choose" | "restore">();
  const [chosen, setChosen] = useState<{ name: string; backup: OpenBackup }>();
  const [error, setError] = useState<string>();

  function choose() {
    return run("choose", async () => {
      try {
        const picked = await pickFile(MAX_BYTES, async (file) =>
          openJsonBackup(await file.text()),
        );
        if (!picked) return;

        setChosen({ name: picked.name, backup: picked.content });
        setError(undefined);
      } catch (reason) {
        setError(errorMessage(reason, "The file couldn't be opened."));
      }
    });
  }

  function restore() {
    return run("restore", async () => {
      if (!chosen) return;

      try {
        chosen.backup.restore();
        preferences.apply(chosen.backup.preferences);
        toast.success({ title: "Backup restored" });
        onRestored();
      } catch (reason) {
        setError(errorMessage(reason, "Restoring failed. Your data wasn't changed."));
      }
    });
  }

  function confirmRestore() {
    Alert.alert(
      "Replace your data?",
      "Everything in Minto will be replaced with this backup. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Replace", style: "destructive", onPress: restore },
      ],
    );
  }

  return { busy, chosen, error, choose, confirmRestore };
}
