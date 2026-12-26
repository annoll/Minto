import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "minto.hide-balance";

/**
 * Whether the Home balance is hidden, remembered between launches. `null`
 * until it is known, so a hidden amount never flashes on screen.
 */
export function useHiddenBalance() {
  const [hidden, setHidden] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => setHidden(saved === "true"))
      // Hidden is the safe side when the choice can't be read.
      .catch(() => setHidden(true));
  }, []);

  function toggle() {
    if (hidden === null) return;

    setHidden(!hidden);
    AsyncStorage.setItem(STORAGE_KEY, String(!hidden)).catch((error) => {
      console.warn("Couldn't save the hidden balance choice", error);
    });
  }

  return { hidden, toggle };
}
