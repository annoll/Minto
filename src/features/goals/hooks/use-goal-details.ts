import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { useToast } from "@/components/ui/toast";
import { useMascotStore } from "@/features/mascot/mascot-store";
import { createId, formatCurrency } from "@/lib/utils";
import { addGoalEntry, deleteGoalEntry } from "../services/goal-contribution-service";
import { deleteGoal, getGoal } from "../services/goal-service";
import { goalErrorMessage } from "../utils/goal-rule-error";

type Goal = NonNullable<Awaited<ReturnType<typeof getGoal>>>;
export type GoalEntry = Goal["entries"][number];
export type GoalEntryType = GoalEntry["type"];

/**
 * One goal and what can be done with its money. It reloads every time the
 * screen comes into focus, so edits show up. `onDeleted` closes the screen.
 */
export function useGoalDetails(goalId: string, onDeleted: () => void) {
  const toast = useToast();
  const react = useMascotStore((state) => state.react);
  // `null` is a goal that isn't there.
  const [goal, setGoal] = useState<Goal | null>();
  const [loadError, setLoadError] = useState<string>();
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);
  const [isCelebrating, setIsCelebrating] = useState(false);

  const reload = useCallback(async () => {
    try {
      setGoal((await getGoal(goalId)) ?? null);
      setLoadError(undefined);
    } catch {
      setLoadError("Couldn't load your goal.");
    }
  }, [goalId]);

  useFocusEffect(
    useCallback(() => {
      setError(undefined);
      reload();
    }, [reload]),
  );

  /** Runs one saving action at a time. Returns an error message, if it failed. */
  async function run(action: () => Promise<void>) {
    if (isBusy.current) return undefined;
    isBusy.current = true;
    setIsSaving(true);
    setError(undefined);

    try {
      await action();
      return undefined;
    } catch (reason) {
      return goalErrorMessage(reason);
    } finally {
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  /** Adds or takes out money. Returns an error message, if it couldn't. */
  function addEntry(type: GoalEntryType, amount: number) {
    return run(async () => {
      const result = await addGoalEntry({
        id: createId("gol"),
        goalId,
        type,
        amount,
        date: Date.now(),
      });

      if (result.reachedTarget) {
        // Minto is still celebrating back on Home.
        react({ mood: "celebrate", cheers: true });
        setIsCelebrating(true);
      } else {
        toast.success({
          title: `${type === "contribution" ? "Added" : "Withdrew"} ${formatCurrency(amount)}`,
        });
      }
      await reload();
    });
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
    if (!goal) return;

    confirm(
      "Delete this goal?",
      "Its history is deleted too.",
      async () => {
        let deleted = false;
        const message = await run(async () => {
          await deleteGoal(goalId);
          deleted = true;
        });

        setError(message);
        if (!deleted) return;
        toast.success({ title: "Goal deleted" });
        onDeleted();
      },
    );
  }

  function confirmDeleteEntry(entry: GoalEntry) {
    confirm(
      "Delete this entry?",
      "The saved amount changes.",
      async () => {
        setError(
          await run(async () => {
            await deleteGoalEntry(entry.id);
            await reload();
          }),
        );
      },
    );
  }

  return {
    goal,
    loadError,
    error,
    isSaving,
    addEntry,
    isCelebrating,
    endCelebration: () => setIsCelebrating(false),
    confirmDelete,
    confirmDeleteEntry,
  };
}
