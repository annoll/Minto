import { sumSpending, type Expense } from "./spending";

type OverviewCategory = {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  /** Removed by the user. */
  isHidden?: boolean;
};

type OverviewBudget = {
  categoryId: string | null;
  /** Integer centavos. */
  amount: number;
  repeats: boolean;
  /** When counting starts partway through the period, or null. */
  since: number | null;
};

export type BudgetItem = {
  category: OverviewCategory;
  /** Integer centavos, or null when none is set. */
  budget: number | null;
  repeats: boolean;
  since: number | null;
  spent: number;
  /** How much of the budget is used, from 0 to 1. */
  progress: number;
  /** Centavos spent past the budget. 0 while within it. */
  over: number;
};

export type BudgetOverview = {
  items: BudgetItem[];
  totalBudget: number;
  /** Includes categories without a budget. */
  totalSpent: number;
};

/** Every category beside its budget and what was spent on it. */
export function getBudgetOverview(
  categories: readonly OverviewCategory[],
  budgets: readonly OverviewBudget[],
  expenses: readonly Expense[],
): BudgetOverview {
  const spending = sumSpending(
    expenses,
    Object.fromEntries(
      budgets.map((budget) => [budget.categoryId ?? "", budget.since ?? undefined]),
    ),
  );
  // A removed category is only there for what was spent on it.
  const listed = categories.filter(
    (category) => !category.isHidden || (spending[category.id] ?? 0) !== 0,
  );
  const items = listed.map((category) => {
    const match = budgets.find((budget) => budget.categoryId === category.id);
    const budget = match?.amount ?? null;
    const spent = spending[category.id] ?? 0;

    return {
      category,
      budget,
      repeats: match?.repeats ?? true,
      since: match?.since ?? null,
      spent,
      progress: budget ? Math.max(Math.min(spent / budget, 1), 0) : 0,
      over: budget === null ? 0 : Math.max(spent - budget, 0),
    };
  });

  return {
    items,
    totalBudget: items.reduce((total, item) => total + (item.budget ?? 0), 0),
    totalSpent: items.reduce((total, item) => total + item.spent, 0),
  };
}
