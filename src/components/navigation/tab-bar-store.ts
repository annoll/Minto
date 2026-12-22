import { create } from "zustand";

type TabBarState = {
  /** True while a full-screen overlay covers the tab bar. */
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
};

/**
 * Lets a screen hide the bottom tab bar (and its floating button) while
 * something full-screen, like the wallet details, is open.
 */
export const useTabBarStore = create<TabBarState>((set) => ({
  hidden: false,
  setHidden: (hidden) => set({ hidden }),
}));
