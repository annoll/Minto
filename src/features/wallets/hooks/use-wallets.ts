import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listWallets } from "../services/wallet-service";
import type { Wallet } from "../types";

/**
 * Loads every wallet, archived ones included, and reloads them every time the
 * screen comes into focus, so changes made on other screens show up when you
 * come back. Call `reload` after changing a wallet on the same screen.
 */
export function useWallets() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    listWallets({ includeArchived: true })
      .then((rows) => {
        if (request !== latestRequest.current) return;
        setWallets(rows);
        setError(null);
        setIsLoading(false);
      })
      .catch((reason: unknown) => {
        if (request !== latestRequest.current) return;
        setError(
          reason instanceof Error ? reason.message : "Something went wrong.",
        );
        setIsLoading(false);
      });
  }, []);

  useFocusEffect(reload);

  return { wallets, isLoading, error, reload };
}
