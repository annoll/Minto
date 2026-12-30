import { useBudgetSummary } from "@/features/budgets/hooks/use-budget-summary";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

/**
 * Whether Home has nothing to show yet: no transaction, goal or budget
 * (`isEmpty`, undefined while loading). Anything that fails to load counts as not empty, so
 * its own section can say so.
 */
export function useIsHomeEmpty(): { isEmpty: boolean | undefined; hasGoals: boolean } {
  const { transactions, isLoading, error } = useTransactions({ limit: 1 });
  const { goals, error: goalsError } = useGoals();
  const budgets = useBudgetSummary();

  const hasGoals = !!goals?.length && !goalsError;

  if (error || goalsError) return { isEmpty: false, hasGoals };
  if (isLoading || !goals || !budgets) return { isEmpty: undefined, hasGoals };

  return { isEmpty: !transactions.length && !goals.length && !budgets.top.length, hasGoals };
}
