import { getBudgetOverview } from "../budget-overview";
import { getBudgetSummary, isPastBudget } from "../budget-summary";

const category = (id: string) => ({ id, name: id, icon: null, color: null });
const categories = [category("food"), category("bus"), category("fun")];
const budget = (categoryId: string, amount: number, since: number | null = null) => ({
  categoryId,
  amount,
  repeats: true,
  since,
});
const expense = (categoryId: string, amount: number, date = 50) => ({
  categoryId,
  amount,
  date,
});
const expenses = [expense("food", 500), expense("bus", 100), expense("fun", 900)];

const overviews = [
  {
    period: "week" as const,
    overview: getBudgetOverview(categories, [budget("food", 400)], expenses),
  },
  {
    period: "month" as const,
    overview: getBudgetOverview(
      categories,
      [budget("food", 4000), budget("bus", 200)],
      expenses,
    ),
  },
];
const range = () => ({ start: 0, end: 100 });

describe("budget summary", () => {
  it("adds up every budget and only what was spent against them", () => {
    const summary = getBudgetSummary(overviews);

    expect(summary.totalBudget).toBe(4600);
    expect(summary.totalSpent).toBe(1100);
    expect(summary.shares.map((share) => share.spent)).toEqual([1000, 100]);
  });

  it("puts the most used budgets first, past the limit included", () => {
    const { top } = getBudgetSummary(overviews, 2);

    expect(top.map((item) => [item.category.id, item.period])).toEqual([
      ["food", "week"],
      ["bus", "month"],
    ]);
  });

  it("knows when an expense is past a budget it counts toward", () => {
    const past = (categoryId: string, date = 50) =>
      isPastBudget(overviews, { categoryId, date }, range);

    expect(past("food")).toBe(true);
    expect(past("bus")).toBe(false);
    expect(past("fun")).toBe(false);
    expect(past("food", 101)).toBe(false);
  });

  it("ignores an expense from before the budget started counting", () => {
    const later = [
      {
        period: "week" as const,
        overview: getBudgetOverview(
          categories,
          [budget("food", 100, 40)],
          [expense("food", 500)],
        ),
      },
    ];

    expect(isPastBudget(later, { categoryId: "food", date: 30 }, range)).toBe(false);
    expect(isPastBudget(later, { categoryId: "food", date: 40 }, range)).toBe(true);
  });
});
