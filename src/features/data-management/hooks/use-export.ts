import { useState } from "react";
import type { TransactionFilters } from "@/features/transactions/utils/filter-transactions";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import {
  buildTransactionsCsv,
  filterForExport,
  getExportRange,
  type RangePreset,
} from "../utils/export-csv";
import { fileName } from "../utils/file-name";
import { useSaveFile, type SaveTarget } from "./use-save-file";

function startOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function useExport() {
  const { transactions, isLoading, error } = useTransactions();
  const { wallets } = useWallets();
  const [preset, setPreset] = useState<RangePreset>("all");
  const [range, setRange] = useState(() => ({ from: startOfMonth(), to: new Date() }));
  const [type, setType] = useState<TransactionFilters["type"]>("all");
  const [walletId, setWalletId] = useState<string | null>(null);
  const { busy, save } = useSaveFile({
    savedTitle: "CSV saved",
    failedTitle: "Export failed",
  });

  const entries = filterForExport(transactions, {
    ...getExportRange(preset, range),
    type,
    walletId,
  });

  // Moving one end past the other takes the other with it.
  function setFrom(from: Date) {
    setRange(({ to }) => ({ from, to: to < from ? from : to }));
  }
  function setTo(to: Date) {
    setRange(({ from }) => ({ from: from > to ? to : from, to }));
  }

  return {
    isLoading,
    error,
    wallets,
    count: entries.length,
    preset,
    setPreset,
    range,
    setFrom,
    setTo,
    type,
    setType,
    walletId,
    setWalletId,
    busy,
    save: (target: SaveTarget) =>
      save(target, async () => ({
        name: fileName("transactions", "csv"),
        mimeType: "text/csv",
        data: buildTransactionsCsv(entries),
      })),
  };
}
