import { getPeriodEnd } from "../../../../lib/utils/period";
import { getBudgetOverview } from "../budget-overview";

const category = (id: string) => ({ id, name: id, icon: null, color: null });

it("counts spending in categories without a budget in the total", () => {
  const overview = getBudgetOverview(
    [category("food"), category("fun"), category("care")],
    [{ categoryId: "food", amount: 1000, repeats: true, since: null }],
    [
      { categoryId: "food", amount: 1500, date: 10 },
      { categoryId: "fun", amount: 200, date: 10 },
    ],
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

it("leaves out what was spent before a budget's start", () => {
  const overview = getBudgetOverview(
    [category("food")],
    [{ categoryId: "food", amount: 1000, repeats: true, since: 100 }],
    [
      { categoryId: "food", amount: 700, date: 99 },
      { categoryId: "food", amount: 300, date: 100 },
    ],
  );

  expect(overview.totalSpent).toBe(300);
  expect(overview.items[0]).toMatchObject({ spent: 300, since: 100 });
});

it("keeps a removed category only while something was spent on it", () => {
  const removed = { id: "cat_pets", name: "Pets", icon: null, color: null, isHidden: true };
  const spent = [{ categoryId: "cat_pets", amount: 500, date: 1 }];

  expect(getBudgetOverview([removed], [], []).items).toEqual([]);
  expect(getBudgetOverview([removed], [], spent).totalSpent).toBe(500);
});
