import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useMascotStore } from "../mascot-store";
import { MOOD_DURATION } from "../utils/reactions";

/**
 * The mood to show on this screen. A passing mood is timed only while the
 * screen is in front, so it isn't used up behind the add form.
 */
export function useMascotMood() {
  const mood = useMascotStore((state) => state.mood);
  const calm = useMascotStore((state) => state.calm);

  useFocusEffect(
    useCallback(() => {
      const duration = MOOD_DURATION[mood];
      if (!duration) return;

      const timer = setTimeout(calm, duration);

      return () => clearTimeout(timer);
    }, [mood, calm]),
  );

  return mood;
}
