import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import { openBackup, type OpenBackup } from "../services/backup-service";
import { pickFile } from "../services/files";
import { errorMessage } from "../utils/error-message";
import { useBusyTask } from "./use-busy-task";

/** Plenty for years of records, and small enough to hold in memory. */
const MAX_BYTES = 50 * 1024 * 1024;

export function useRestore(onRestored: () => void) {
  const toast = useToast();
  const { busy, run } = useBusyTask<"choose" | "restore">();
  const [chosen, setChosen] = useState<{ name: string; backup: OpenBackup }>();
  const [error, setError] = useState<string>();
  const current = useRef<OpenBackup | undefined>(undefined);
  const isMounted = useRef(true);
  const isRestoring = useRef(false);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
      // A running restore still needs it, and closes it when done.
      if (!isRestoring.current) current.current?.close().catch(() => {});
    };
  }, []);

  function choose() {
    return run("choose", async () => {
      try {
        const picked = await pickFile(MAX_BYTES, async (file) =>
          openBackup(await file.bytes()),
        );
        if (!picked) return;

        if (!isMounted.current) {
          await picked.content.close();
          return;
        }

        await current.current?.close();
        current.current = picked.content;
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
      isRestoring.current = true;

      try {
        await chosen.backup.restore();
        toast.success({ title: "Backup restored" });
        if (isMounted.current) onRestored();
      } catch (reason) {
        setError(errorMessage(reason, "Restoring failed. Your data wasn't changed."));
      } finally {
        isRestoring.current = false;
        if (!isMounted.current) await chosen.backup.close().catch(() => {});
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
