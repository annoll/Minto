import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listCategories } from "@/features/transactions/services/transaction-service";
import type { Period } from "@/lib/utils/period";
import { getSpendingByCategory, listBudgets } from "../services/budget-service";
import { getBudgetOverview, type BudgetOverview } from "../utils/budget-overview";

/**
 * Loads each expense category's budget and spending for the running period, and
 * reloads them every time the screen comes into focus. While another period
 * loads, the previous one stays, so check `loadedPeriod`.
 */
export function useBudgets(period: Period) {
  const [data, setData] = useState<{ period: Period; overview: BudgetOverview }>();
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;
    const now = Date.now();

    Promise.all([
      listCategories("expense"),
      listBudgets(period, now),
      getSpendingByCategory(period, now),
    ])
      .then(([categories, budgets, spending]) => {
        if (request !== latestRequest.current) return;
        setData({ period, overview: getBudgetOverview(categories, budgets, spending) });
        setError(undefined);
      })
      .catch(() => {
        if (request === latestRequest.current) setError("Please try again.");
      });
  }, [period]);

  useFocusEffect(reload);

  return { overview: data?.overview, loadedPeriod: data?.period, error };
}
