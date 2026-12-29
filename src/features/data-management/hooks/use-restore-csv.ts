import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { createId } from "@/lib/utils";
import type { BalanceMode } from "../components/balance-choice";
import { pickFile } from "../services/files";
import { ImportError, saveImport } from "../services/import-service";
import {
  loadRecords,
  MAX_CSV_BYTES,
  readCsv,
  type CsvFile,
  type ImportRecords,
} from "../services/import-source";
import { errorMessage } from "../utils/error-message";
import { isMintoCsv, planRestore } from "../utils/restore-plan";
import { useBusyTask } from "./use-busy-task";

export function useRestoreCsv(onRestored: () => void) {
  const toast = useToast();
  const { busy, run } = useBusyTask<"choose" | "restore">();
  const [chosen, setChosen] = useState<{
    name: string;
    file: CsvFile;
    records: ImportRecords;
  }>();
  const [balanceMode, setBalanceMode] = useState<BalanceMode>("keep");
  const [error, setError] = useState<string>();

  const plan = useMemo(
    () =>
      chosen
        ? planRestore({ ...chosen.file, ...chosen.records, now: Date.now() })
        : undefined,
    [chosen],
  );
  const entries = useMemo(
    () => (plan?.rows ?? []).flatMap((row) => (row.status === "new" ? [row.entry] : [])),
    [plan],
  );

  function choose() {
    return run("choose", async () => {
      try {
        const picked = await pickFile(MAX_CSV_BYTES, (source) => source.text());
        if (!picked) return;

        const file = readCsv(picked.content);

        if (!isMintoCsv(file.header)) {
          throw new ImportError(
            "Minto didn't make this CSV. Use Import from other apps instead.",
          );
        }

        setChosen({ name: picked.name, file, records: await loadRecords() });
        setBalanceMode("keep");
        setError(undefined);
      } catch (reason) {
        setError(errorMessage(reason, "The file couldn't be read."));
      }
    });
  }

  function restore() {
    return run("restore", async () => {
      try {
        await saveImport(entries, {
          keepBalances: balanceMode === "keep",
          createId: () => createId("txn"),
          adjustmentNote: "CSV restore",
        });
        toast.success({
          title: "Transactions restored",
          description: `${entries.length} ${entries.length === 1 ? "transaction" : "transactions"} added`,
        });
        onRestored();
      } catch (reason) {
        setError(errorMessage(reason, "Restoring failed. Nothing was saved."));
      }
    });
  }

  return {
    busy,
    chosen,
    plan,
    entries,
    error,
    balanceMode,
    // A refused restore is worth trying again with the other choice.
    setBalanceMode: (mode: BalanceMode) => {
      setError(undefined);
      setBalanceMode(mode);
    },
    choose,
    restore,
  };
}
