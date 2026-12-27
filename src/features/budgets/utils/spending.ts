export type Expense = {
  categoryId: string | null;
  /** Integer centavos. */
  amount: number;
  /** Milliseconds. */
  date: number;
};

/**
 * Centavos spent per category. A category in `countFrom` leaves out anything
 * dated before its time.
 */
export function sumSpending(
  expenses: readonly Expense[],
  countFrom: Readonly<Record<string, number | undefined>> = {},
): Record<string, number> {
  const totals: Record<string, number> = {};

  for (const { categoryId, amount, date } of expenses) {
    const id = categoryId ?? "";

    if (date < (countFrom[id] ?? 0)) continue;
    totals[id] = (totals[id] ?? 0) + amount;
  }

  return totals;
}
