import { create } from "zustand";
import type { WalletFilter } from "./utils/wallet-filter";

type WalletSelectionState = {
  filter: WalletFilter;
  /** `null` shows the first card. */
  selectedId: string | null;
  setFilter: (filter: WalletFilter) => void;
  select: (id: string) => void;
  /** Brings a wallet's card to the middle, such as one that was just added. */
  show: (id: string) => void;
};

/** Which card the Wallets screen is on, until the app closes. */
export const useWalletSelection = create<WalletSelectionState>()((set) => ({
  filter: "all",
  selectedId: null,
  // A new filter is a new list, which starts from its first card.
  setFilter: (filter) => set({ filter, selectedId: null }),
  select: (selectedId) => set({ selectedId }),
  show: (selectedId) => set({ filter: "all", selectedId }),
}));
