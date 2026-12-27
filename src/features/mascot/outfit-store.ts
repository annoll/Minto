import { useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { OutfitSlot } from "./data/outfits";
import { getWornOutfits, type Wearing } from "./utils/worn-outfits";

type OutfitState = {
  wearing: Wearing;
  /** `null` takes off what is in the slot. */
  wear: (slot: OutfitSlot, id: string | null) => void;
};

/** What Minto has on, remembered between launches. */
export const useOutfitStore = create<OutfitState>()(
  persist(
    (set) => ({
      wearing: {},
      wear: (slot, id) =>
        set((state) => ({ wearing: { ...state.wearing, [slot]: id ?? undefined } })),
    }),
    { name: "minto.outfit", storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** The outfits to draw on Minto. */
export function useWornOutfits() {
  const wearing = useOutfitStore((state) => state.wearing);

  return useMemo(() => getWornOutfits(wearing), [wearing]);
}
