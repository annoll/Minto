import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { createId } from "@/lib/utils";
import type { BalanceMode } from "../components/balance-choice";
import { pickFile } from "../services/files";
import { saveImport } from "../services/import-service";
import {
  loadRecords,
  MAX_CSV_BYTES,
  readCsv,
  type CsvFile,
  type ImportRecords,
} from "../services/import-source";
import { detectDateOrder, parseCsvAmount, type DateOrder } from "../utils/csv-values";
import { errorMessage } from "../utils/error-message";
import {
  guessMapping,
  planImport,
  type ColumnMapping,
  type ImportField,
  type TypeRule,
} from "../utils/import-plan";
import { useBusyTask } from "./use-busy-task";

export function useImport(onImported: () => void) {
  const toast = useToast();
  const { busy, run } = useBusyTask<"choose" | "import">();
  const [file, setFile] = useState<CsvFile & { name: string }>();
  const [records, setRecords] = useState<ImportRecords>();
  const [error, setError] = useState<string>();
  const [mapping, setMapping] = useState<ColumnMapping>(() => guessMapping([]));
  const [typeRule, setTypeRule] = useState<TypeRule>("expense");
  const [dateOrder, setDateOrder] = useState<DateOrder>("mdy");
  const [walletId, setWalletId] = useState<string | null>(null);
  const [balanceMode, setBalanceMode] = useState<BalanceMode>("keep");
  const [includeDuplicates, setIncludeDuplicates] = useState(false);

  // A refused import is worth trying again once a choice changes.
  const changing =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      setError(undefined);
      set(value);
    };

  const column = (rows: string[][], index: number | null) =>
    index === null ? [] : rows.map((row) => row[index] ?? "");

  const hasDatesToOrder = useMemo(
    () => (file ? detectDateOrder(column(file.rows, mapping.date)).isUsed : false),
    [file, mapping.date],
  );

  const isMapped = mapping.date !== null && mapping.amount !== null;

  const plan = useMemo(() => {
    if (!file || !records || !isMapped) return undefined;

    return planImport({
      rows: file.rows,
      mapping,
      typeRule,
      dateOrder,
      defaultWalletId: walletId,
      wallets: records.wallets,
      categories: records.categories,
      existing: records.existing,
      now: Date.now(),
    });
  }, [file, records, isMapped, mapping, typeRule, dateOrder, walletId]);

  const entries = useMemo(
    () =>
      (plan?.rows ?? []).flatMap((row) =>
        row.status === "new" || (includeDuplicates && row.status === "duplicate")
          ? [row.entry]
          : [],
      ),
    [plan, includeDuplicates],
  );

  function choose() {
    return run("choose", async () => {
      try {
        const picked = await pickFile(MAX_CSV_BYTES, (source) => source.text());
        if (!picked) return;

        const { header, rows } = readCsv(picked.content);
        const loaded = await loadRecords();
        const guessed = guessMapping(header);
        const hasNegative = column(rows, guessed.amount).some(
          (value) => (parseCsvAmount(value) ?? 0) < 0,
        );
        const usable = loaded.wallets.filter((wallet) => !wallet.isArchived);

        setRecords(loaded);
        setFile({ name: picked.name, header, rows });
        setMapping(guessed);
        setTypeRule(hasNegative ? "sign" : "expense");
        setDateOrder(detectDateOrder(column(rows, guessed.date)).order);
        setWalletId((usable.find((w) => w.type !== "credit") ?? usable[0])?.id ?? null);
        setBalanceMode("keep");
        setIncludeDuplicates(false);
        setError(undefined);
      } catch (reason) {
        setError(errorMessage(reason, "The file couldn't be read."));
      }
    });
  }

  function mapColumn(field: ImportField, index: number | null) {
    // A column can only be one thing.
    setMapping((current) => {
      const next = { ...current };
      for (const key of Object.keys(next) as ImportField[]) {
        if (index !== null && next[key] === index) next[key] = null;
      }
      next[field] = index;
      return next;
    });
    if (field === "date" && file) {
      setDateOrder(detectDateOrder(column(file.rows, index)).order);
    }
    setError(undefined);
  }

  function importEntries() {
    return run("import", async () => {
      try {
        await saveImport(entries, {
          keepBalances: balanceMode === "keep",
          createId: () => createId("txn"),
        });
        toast.success({
          title: "Import finished",
          description: `${entries.length} ${entries.length === 1 ? "transaction" : "transactions"} added`,
        });
        onImported();
      } catch (reason) {
        setError(errorMessage(reason, "Importing failed. Nothing was saved."));
      }
    });
  }

  return {
    busy,
    file,
    records,
    error,
    mapping,
    mapColumn,
    isMapped,
    typeRule,
    setTypeRule: changing(setTypeRule),
    hasDatesToOrder,
    dateOrder,
    setDateOrder: changing(setDateOrder),
    walletId,
    setWalletId: changing(setWalletId),
    balanceMode,
    setBalanceMode: changing(setBalanceMode),
    includeDuplicates,
    setIncludeDuplicates: changing(setIncludeDuplicates),
    plan,
    entries,
    choose,
    importEntries,
  };
}
