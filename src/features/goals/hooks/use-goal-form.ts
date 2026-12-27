import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import { useMascotStore } from "@/features/mascot/mascot-store";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { centavosToInput } from "@/features/wallets/utils/centavos-to-input";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { createId, formatCurrency } from "@/lib/utils";
import { GOAL_ICONS, type GoalIcon } from "../data/goal-icons";
import { addGoalEntry, deleteGoalEntry } from "../services/goal-contribution-service";
import { createGoal, deleteGoal, getGoal, updateGoal } from "../services/goal-service";
import { GoalRuleError } from "../utils/goal-rule-error";

type Goal = NonNullable<Awaited<ReturnType<typeof getGoal>>>;
export type GoalEntryType = Goal["entries"][number]["type"];

type Draft = {
  name?: string;
  target?: string;
  targetDate?: number | null;
  icon?: GoalIcon;
  linked?: boolean;
  walletId?: string;
};

function messageFor(reason: unknown) {
  return reason instanceof GoalRuleError ? reason.message : "Couldn't save. Please try again.";
}

/**
 * The goal screen's fields and actions, for a new goal or the one with
 * `goalId`. `onDone` closes the screen.
 */
export function useGoalForm(goalId: string | undefined, onDone: () => void) {
  const toast = useToast();
  const react = useMascotStore((state) => state.react);
  const { wallets, isLoading: areWalletsLoading, reload: reloadWallets } = useWallets();
  // `null` is a goal that isn't there.
  const [goal, setGoal] = useState<Goal | null>();
  const [draft, setDraft] = useState<Draft>({});
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  const reload = useCallback(async () => {
    if (!goalId) return;

    try {
      setGoal((await getGoal(goalId)) ?? null);
    } catch {
      setError("Couldn't load your goal.");
    }
  }, [goalId]);

  useEffect(() => {
    reload();
  }, [reload]);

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

  /** Runs one saving action at a time. Returns whether it worked. */
  async function run(action: () => Promise<void>) {
    if (isBusy.current) return false;
    isBusy.current = true;
    setIsSaving(true);
    setError(undefined);

    try {
      await action();
      return true;
    } catch (reason) {
      setError(messageFor(reason));
      return false;
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  async function submit() {
    if (!canSubmit) return;
    const input = { name, targetAmount, targetDate, icon, walletId };

    const worked = await run(() =>
      goalId ? updateGoal(goalId, input) : createGoal(createId("goal"), input),
    );
    if (!worked) return;

    toast.success({ title: goalId ? "Goal saved" : "Goal added" });
    onDone();
  }

  /** Adds or takes out money. Returns an error message, if it couldn't. */
  async function addEntry(type: GoalEntryType, amount: number) {
    if (!goalId || isBusy.current) return undefined;
    isBusy.current = true;
    setIsSaving(true);

    try {
      const result = await addGoalEntry({
        id: createId("gol"),
        goalId,
        walletId: savedWalletId,
        type,
        amount,
        date: Date.now(),
      });

      if (result.reachedTarget) react({ mood: "celebrate", cheers: true });
      toast.success({
        title: result.reachedTarget
          ? "Goal reached!"
          : `${type === "contribution" ? "Added" : "Withdrew"} ${formatCurrency(amount)}`,
      });
      await Promise.all([reload(), reloadWallets()]);
      return undefined;
    } catch (reason) {
      return messageFor(reason);
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  function confirm(title: string, message: string, onPress: () => void) {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress },
      ],
      { cancelable: true },
    );
  }

  function confirmDelete() {
    if (!goalId || !goal) return;
    const fromWallets = goal.entries.some((entry) => entry.walletId);

    confirm(
      "Delete this goal?",
      fromWallets && saved > 0
        ? "Money taken from a wallet for this goal goes back to it."
        : "Its history is deleted too.",
      async () => {
        if (!(await run(() => deleteGoal(goalId)))) return;
        toast.success({ title: "Goal deleted" });
        onDone();
      },
    );
  }

  function confirmDeleteEntry(entry: Goal["entries"][number]) {
    confirm(
      "Delete this entry?",
      entry.walletId ? "The wallet balance is put back too." : "The saved amount changes.",
      async () => {
        await run(async () => {
          await deleteGoalEntry(entry.id);
          await Promise.all([reload(), reloadWallets()]);
        });
      },
    );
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
    /** The link on screen differs from the saved one. */
    isLinkChanged: !!goal && !areWalletsLoading && walletId !== savedWalletId,
    change,
    error: error ?? (isWalletMissing ? "Couldn't load the linked wallet." : undefined),
    canSubmit,
    isSaving,
    submit,
    addEntry,
    confirmDelete,
    confirmDeleteEntry,
  };
}
