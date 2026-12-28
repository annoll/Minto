import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listActivity } from "../services/activity-service";
import type { TransactionEntry } from "../types";

type Options = {
  limit?: number;
  walletId?: string;
  /** Leaves out anything dated before this time. */
  since?: number;
  /** Changing it reloads, for changes made without leaving the screen. */
  version?: number;
};

/**
 * Loads transactions and goal moves, newest first, and reloads them every time
 * the screen comes into focus.
 */
export function useTransactions({ limit, walletId, since, version }: Options = {}) {
  const [transactions, setTransactions] = useState<TransactionEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    listActivity({ limit, walletId, since })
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
  }, [limit, walletId, since, version]);

  useFocusEffect(reload);

  return { transactions, isLoading, error };
}
