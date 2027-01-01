import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { postDueCharges } from "../services/post-charges";

function post() {
  try {
    postDueCharges();
  } catch (reason) {
    // The app still opens, and the next launch tries again.
    console.warn("Could not add installment charges:", reason);
  }
}

/**
 * Posts billed charges at launch and on every return to the app. False until
 * the first run, so that no screen reads the balances before it.
 */
export function usePostCharges(databaseReady: boolean) {
  const [posted, setPosted] = useState(false);

  useEffect(() => {
    if (!databaseReady) return;

    post();
    setPosted(true);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") post();
    });

    return () => subscription.remove();
  }, [databaseReady]);

  return posted;
}
