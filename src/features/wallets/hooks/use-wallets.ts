import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listWallets } from "../services/wallet-service";
import type { Wallet } from "../types";

/**
 * Loads active wallets and reloads them every time the screen comes into
 * focus, so changes made on other screens show up when you come back.
 */
export function useWallets() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      listWallets()
        .then((rows) => {
          if (!active) return;
          setWallets(rows);
          setError(null);
          setIsLoading(false);
        })
        .catch((reason: unknown) => {
          if (!active) return;
          setError(
            reason instanceof Error ? reason.message : "Something went wrong.",
          );
          setIsLoading(false);
        });

      return () => {
        active = false;
      };
    }, []),
  );

  return { wallets, isLoading, error };
}
