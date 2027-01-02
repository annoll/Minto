import { useEffect } from "react";
import { AppState } from "react-native";
import { useReminderStore } from "../reminder-store";
import { syncReminders } from "../services/reminder-scheduler";

/**
 * Reschedules at launch, when the settings load or change, and on returning to
 * or leaving the app, which catches payments made anywhere in it. Charges are
 * posted first on return, as that listener was added earlier.
 */
export function useReminderSync(ready: boolean) {
  const { enabled, before, onDue, overdue } = useReminderStore();

  useEffect(() => {
    if (ready) syncReminders();
  }, [ready, enabled, before, onDue, overdue]);

  useEffect(() => {
    if (!ready) return;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" || state === "background") syncReminders();
    });

    return () => subscription.remove();
  }, [ready]);
}
