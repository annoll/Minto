import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listTransactions } from "../services/transaction-service";
import type { TransactionEntry } from "../types";

type Options = {
  limit?: number;
  walletId?: string;
  /** Changing it reloads, for changes made without leaving the screen. */
  version?: number;
};

/**
 * Loads transactions, newest first, and reloads them every time the screen
 * comes into focus.
 */
export function useTransactions({ limit, walletId, version }: Options = {}) {
  const [transactions, setTransactions] = useState<TransactionEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    listTransactions({ limit, walletId })
      .then((rows) => {
        if (request !== latestRequest.current) return;
        setTransactions(rows);
        setError(undefined);
        setIsLoading(false);
      })
      .catch(() => {
        if (request !== latestRequest.current) return;
        setError("Please try again.");
        setIsLoading(false);
      });
  }, [limit, walletId, version]);

  useFocusEffect(reload);

  return { transactions, isLoading, error };
}
