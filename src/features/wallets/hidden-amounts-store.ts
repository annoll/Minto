import { create } from "zustand";

type HiddenAmountsState = {
  hidden: boolean;
  toggle: () => void;
};

/** Whether the amounts on the wallet cards are hidden, until the app closes. */
export const useHiddenAmounts = create<HiddenAmountsState>()((set) => ({
  hidden: false,
  toggle: () => set((state) => ({ hidden: !state.hidden })),
}));
