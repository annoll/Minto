import { create } from "zustand";

type WalletSelectionState = {
  /** `null` shows the first card. */
  selectedId: string | null;
  select: (id: string) => void;
  /** Brings a wallet's card to the middle, such as one that was just added. */
  show: (id: string) => void;
};

/** Which card the Wallets screen is on, until the app closes. */
export const useWalletSelection = create<WalletSelectionState>()((set) => ({
  selectedId: null,
  select: (selectedId) => set({ selectedId }),
  show: (selectedId) => set({ selectedId }),
}));
