import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listGoals } from "../services/goal-service";

type Goals = Awaited<ReturnType<typeof listGoals>>;

/** Loads the goals, and reloads them every time the screen comes into focus. */
export function useGoals() {
  const [goals, setGoals] = useState<Goals>();
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    listGoals()
      .then((rows) => {
        if (request !== latestRequest.current) return;
        setGoals(rows);
        setError(undefined);
      })
      .catch(() => {
        if (request === latestRequest.current) setError("Please try again.");
      });
  }, []);

  useFocusEffect(reload);

  return { goals, error };
}
