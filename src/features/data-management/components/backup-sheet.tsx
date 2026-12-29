import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Text } from "@/components/ui/text";
import { useSaveFile } from "../hooks/use-save-file";
import { createBackup } from "../services/backup-service";
import { fileName } from "../utils/file-name";
import { SaveButtons } from "./save-buttons";

type BackupSheetProps = { visible: boolean; onClose: () => void };

export function BackupSheet({ visible, onClose }: BackupSheetProps) {
  const { busy, save } = useSaveFile({
    savedTitle: "Backup saved",
    failedTitle: "Backup failed",
    onDone: onClose,
  });

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text className="text-lg font-bold text-text-primary">Back up</Text>
      <Text className="mb-4 mt-1 text-sm leading-5 text-text-secondary">
        One file with all your wallets, categories, transactions, budgets and goals.
        It isn't encrypted, so keep it somewhere private.
      </Text>

      <SaveButtons
        busy={busy}
        onPress={(target) =>
          save(target, async () => ({
            name: fileName("backup", "db"),
            mimeType: "application/octet-stream",
            data: await createBackup(),
          }))
        }
      />
    </BottomSheet>
  );
}
