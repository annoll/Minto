import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { getTransaction } from "../services/transaction-service";
import type { TransactionDetails } from "../types";

/** Loads one transaction, again each time the screen comes into focus. */
export function useTransaction(id: string) {
  const [transaction, setTransaction] = useState<TransactionDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      getTransaction(id)
        .then((row) => {
          if (!active) return;
          setTransaction(row);
          setIsLoading(false);
        })
        .catch(() => {
          if (active) setIsLoading(false);
        });

      return () => {
        active = false;
      };
    }, [id]),
  );

  return { transaction, isLoading };
}
