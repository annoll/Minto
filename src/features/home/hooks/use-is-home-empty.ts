import { useBudgetSummary } from "@/features/budgets/hooks/use-budget-summary";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

/**
 * Whether Home has nothing to show yet: no transaction, goal or budget.
 * Undefined while loading. Anything that fails to load counts as not empty, so
 * its own section can say so.
 */
export function useIsHomeEmpty(): boolean | undefined {
  const { transactions, isLoading, error } = useTransactions({ limit: 1 });
  const { goals, error: goalsError } = useGoals();
  const budgets = useBudgetSummary();

  if (error || goalsError) return false;
  if (isLoading || !goals || !budgets) return undefined;

  return !transactions.length && !goals.length && !budgets.top.length;
}
