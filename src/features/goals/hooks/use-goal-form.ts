import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { centavosToInput } from "@/features/wallets/utils/centavos-to-input";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { createId } from "@/lib/utils";
import { GOAL_ICONS, type GoalIcon } from "../data/goal-icons";
import { createGoal, getGoal, updateGoal } from "../services/goal-service";
import { goalErrorMessage } from "../utils/goal-rule-error";

type Goal = NonNullable<Awaited<ReturnType<typeof getGoal>>>;

type Draft = {
  name?: string;
  target?: string;
  targetDate?: number | null;
  icon?: GoalIcon;
};

/**
 * The fields of a new goal, or of the one with `goalId`. `onDone` closes the
 * screen.
 */
export function useGoalForm(goalId: string | undefined, onDone: () => void) {
  const toast = useToast();
  // `null` is a goal that isn't there.
  const [goal, setGoal] = useState<Goal | null>();
  const [draft, setDraft] = useState<Draft>({});
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  useEffect(() => {
    if (!goalId) return;

    getGoal(goalId)
      .then((row) => setGoal(row ?? null))
      .catch(() => setError("Couldn't load your goal."));
  }, [goalId]);

  const name = draft.name ?? goal?.name ?? "";
  const target = draft.target ?? (goal ? centavosToInput(goal.targetAmount) : "");
  const targetDate =
    draft.targetDate !== undefined ? draft.targetDate : (goal?.targetDate ?? null);
  const icon = draft.icon ?? (goal?.icon as GoalIcon | undefined) ?? GOAL_ICONS[0].icon;
  const targetAmount = parseMoneyToCentavos(target) ?? 0;
  const isReady = !goalId || !!goal;
  const canSubmit = isReady && !!name.trim() && targetAmount > 0 && !isSaving;

  function change(next: Draft) {
    setDraft((current) => ({ ...current, ...next }));
    setError(undefined);
  }

  async function submit() {
    // The ref stops a second tap before the button has had time to disable.
    if (!canSubmit || isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);
    setError(undefined);
    const input = { name, targetAmount, targetDate, icon };

    try {
      await (goalId ? updateGoal(goalId, input) : createGoal(createId("goal"), input));
      toast.success({ title: goalId ? "Goal saved" : "Goal added" });
      onDone();
    } catch (reason) {
      setError(goalErrorMessage(reason));
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  return {
    goal,
    isReady,
    name,
    target,
    targetDate,
    icon,
    change,
    error,
    canSubmit,
    isSaving,
    submit,
  };
}
