import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type NameState = {
  /** Empty until the user sets one. */
  name: string;
  setName: (name: string) => void;
};

/** What Minto calls the user, remembered between launches. */
export const useNameStore = create<NameState>()(
  persist(
    (set) => ({
      name: "",
      setName: (name) => set({ name: name.trim() }),
    }),
    { name: "minto.name", storage: createJSONStorage(() => AsyncStorage) },
  ),
);
