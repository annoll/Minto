import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_REMINDERS, type ReminderSettings } from "./utils/reminders";

type ReminderState = ReminderSettings & {
  change: (changes: Partial<ReminderSettings>) => void;
};

export const useReminderStore = create<ReminderState>()(
  persist(
    (set) => ({ ...DEFAULT_REMINDERS, change: (changes) => set(changes) }),
    { name: "minto.installment-reminders", storage: createJSONStorage(() => AsyncStorage) },
  ),
);
