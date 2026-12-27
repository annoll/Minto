import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listCategories } from "@/features/transactions/services/transaction-service";
import type { Period } from "@/lib/utils/period";
import { listBudgets, listPeriodExpenses } from "../services/budget-service";
import { getBudgetOverview, type BudgetOverview } from "../utils/budget-overview";
import type { Expense } from "../utils/spending";

type Loaded = { period: Period; overview: BudgetOverview; expenses: Expense[] };

/**
 * Loads each expense category's budget and spending for the running period, and
 * reloads them every time the screen comes into focus. While another period
 * loads, the previous one stays, so check `loadedPeriod`.
 */
export function useBudgets(period: Period) {
  const [data, setData] = useState<Loaded>();
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;
    const now = Date.now();

    Promise.all([
      listCategories("expense"),
      listBudgets(period, now),
      listPeriodExpenses(period, now),
    ])
      .then(([categories, budgets, expenses]) => {
        if (request !== latestRequest.current) return;
        const overview = getBudgetOverview(categories, budgets, expenses);

        setData({ period, overview, expenses });
        setError(undefined);
      })
      .catch(() => {
        if (request === latestRequest.current) setError("Please try again.");
      });
  }, [period]);

  useFocusEffect(reload);

  return {
    overview: data?.overview,
    expenses: data?.expenses ?? [],
    loadedPeriod: data?.period,
    error,
  };
}
