import { useEffect, useState } from "react";
import { getWallet } from "@/features/wallets/services/wallet-service";
import type { Wallet } from "@/features/wallets/types";

/** Loads one wallet. `wallet` stays null if it doesn't exist or can't be read. */
export function useWallet(walletId: string) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getWallet(walletId)
      .then((row) => {
        if (active) setWallet(row);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [walletId]);

  return { wallet, isLoading };
}
