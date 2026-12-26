import { getPeriodEnd } from "../../../../lib/utils/period";
import { getBudgetOverview } from "../budget-overview";

const category = (id: string) => ({ id, name: id, icon: null, color: null });

it("counts spending in categories without a budget in the total", () => {
  const overview = getBudgetOverview(
    [category("food"), category("fun"), category("care")],
    [{ categoryId: "food", amount: 1000, repeats: true }],
    { food: 1500, fun: 200 },
  );

  expect(overview.totalBudget).toBe(1000);
  expect(overview.totalSpent).toBe(1700);
  expect(overview.items[0]).toMatchObject({ progress: 1, over: 500 });
  expect(overview.items[1]).toMatchObject({ budget: null, spent: 200, over: 0 });
});

it("ends a period just before the next one starts", () => {
  const now = new Date(2026, 11, 16, 12).getTime();

  expect(getPeriodEnd("week", now)).toBe(new Date(2026, 11, 21).getTime() - 1);
  expect(getPeriodEnd("month", now)).toBe(new Date(2027, 0, 1).getTime() - 1);
  expect(getPeriodEnd("year", now)).toBe(new Date(2027, 0, 1).getTime() - 1);
});
