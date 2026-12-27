import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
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
  linked?: boolean;
  walletId?: string;
};

/**
 * The fields of a new goal, or of the one with `goalId`. `onDone` closes the
 * screen.
 */
export function useGoalForm(goalId: string | undefined, onDone: () => void) {
  const toast = useToast();
  const { wallets, isLoading: areWalletsLoading } = useWallets();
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

  const wallet = wallets.find((option) => option.id === goal?.walletId);
  const savedWalletId = wallet?.id ?? null;
  const walletOptions = wallets.filter(
    (option) =>
      option.id === savedWalletId || (!option.isArchived && option.type !== "credit"),
  );

  const name = draft.name ?? goal?.name ?? "";
  const target = draft.target ?? (goal ? centavosToInput(goal.targetAmount) : "");
  const targetDate =
    draft.targetDate !== undefined ? draft.targetDate : (goal?.targetDate ?? null);
  const icon = draft.icon ?? (goal?.icon as GoalIcon | undefined) ?? GOAL_ICONS[0].icon;
  const saved = goal?.saved ?? 0;
  // The link is locked while something is saved, so an unsaved change is dropped.
  const linked = saved > 0 ? savedWalletId !== null : (draft.linked ?? savedWalletId !== null);
  const walletId = !linked
    ? null
    : saved > 0
      ? savedWalletId
      : (draft.walletId ??
        savedWalletId ??
        (walletOptions.length === 1 ? walletOptions[0].id : null));
  const targetAmount = parseMoneyToCentavos(target) ?? 0;
  // A linked wallet that isn't in the list means the wallets failed to load.
  const isWalletMissing = !areWalletsLoading && !!goal?.walletId && !wallet;
  const isReady = !areWalletsLoading && (!goalId || (!!goal && !isWalletMissing));
  const canSubmit =
    isReady && !!name.trim() && targetAmount > 0 && (!linked || !!walletId) && !isSaving;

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
    const input = { name, targetAmount, targetDate, icon, walletId };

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
    linked,
    walletId,
    walletOptions,
    savedWallet: wallet,
    saved,
    change,
    error: error ?? (isWalletMissing ? "Couldn't load the linked wallet." : undefined),
    canSubmit,
    isSaving,
    submit,
  };
}
