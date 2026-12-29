import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { loadAllBudgetOverviews } from "../services/budget-overview-service";
import { getBudgetSummary, type BudgetSummary } from "../utils/budget-summary";

/**
 * All budgets together, reloaded every time the screen comes into focus.
 * Undefined while loading, null if it couldn't be loaded. `limit` is how many
 * budgets `top` holds.
 */
export function useBudgetSummary(limit?: number) {
  const [summary, setSummary] = useState<BudgetSummary | null>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    loadAllBudgetOverviews()
      .then((overviews) => {
        if (request === latestRequest.current) setSummary(getBudgetSummary(overviews, limit));
      })
      .catch(() => {
        if (request === latestRequest.current) setSummary(null);
      });
  }, [limit]);

  useFocusEffect(reload);

  return summary;
}
