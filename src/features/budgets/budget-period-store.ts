import { create } from "zustand";
import type { Period } from "@/lib/utils/period";

type BudgetPeriodState = {
  period: Period;
  setPeriod: (period: Period) => void;
};

/**
 * Which budgets are on screen. Shared, so the list follows the period that was
 * just saved on the set budget screen.
 */
export const useBudgetPeriodStore = create<BudgetPeriodState>((set) => ({
  period: "month",
  setPeriod: (period) => set({ period }),
}));
