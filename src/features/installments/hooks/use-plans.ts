import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listPlans, type PlanView } from "../services/plan-queries";

/** Every plan, or one wallet's, reloaded when the screen comes into focus. */
export function usePlans(walletId?: string, version?: number) {
  const [plans, setPlans] = useState<PlanView[]>();
  const [error, setError] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      try {
        setPlans(listPlans(walletId));
        setError(undefined);
      } catch {
        setError("Please try again.");
      }
    }, [walletId, version]),
  );

  return { plans, error };
}
