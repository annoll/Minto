import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { getPlan, getBilledUnpaid, type PlanDetails } from "../services/plan-queries";
import { syncReminders } from "../services/reminder-scheduler";
import { installmentErrorMessage } from "../utils/error-message";

/** One plan and a way to run what changes it, one action at a time. */
export function usePlan(planId: string) {
  // `null` is a plan that isn't there.
  const [plan, setPlan] = useState<PlanDetails | null>();
  const [billedUnpaid, setBilledUnpaid] = useState(0);
  const [loadError, setLoadError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = useRef(false);

  const reload = useCallback(() => {
    try {
      const next = getPlan(planId);
      setPlan(next);
      setBilledUnpaid(next ? getBilledUnpaid(next.walletId) : 0);
      setLoadError(undefined);
    } catch {
      setLoadError("Please try again.");
    }
  }, [planId]);

  useFocusEffect(reload);

  /** Returns an error message, or undefined once it is saved. */
  async function run(action: () => Promise<unknown>) {
    if (isBusy.current) return "Still saving the last change.";
    isBusy.current = true;
    setIsSaving(true);

    try {
      await action();
      syncReminders();
      reload();
      return undefined;
    } catch (reason) {
      return installmentErrorMessage(reason);
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  return { plan, billedUnpaid, loadError, isSaving, run, reload };
}
