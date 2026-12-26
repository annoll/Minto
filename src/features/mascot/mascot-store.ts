import { create } from "zustand";
import type { MascotMood } from "@/components/ui/mascot";
import { nextMood, type Reaction } from "./utils/reactions";

type MascotState = {
  mood: MascotMood;
  react: (reaction: Reaction | null) => void;
  /** Ends a passing mood. */
  calm: () => void;
};

/**
 * Minto's mood. It is only kept in memory, so closing the app (not just leaving
 * it) brings Minto back to idle.
 */
export const useMascotStore = create<MascotState>((set) => ({
  mood: "idle",
  react: (reaction) => {
    if (reaction) set((state) => ({ mood: nextMood(state.mood, reaction) }));
  },
  calm: () => set({ mood: "idle" }),
}));
