import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listCategories } from "@/features/transactions/services/transaction-service";
import type { Category, EntryType } from "@/features/transactions/types";

/**
 * The categories of one type, reloaded every time the screen comes into focus.
 * Undefined while loading.
 */
export function useCategoryList(type: EntryType) {
  const [rows, setRows] = useState<Category[]>();
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    listCategories(type)
      .then((loaded) => {
        if (request !== latestRequest.current) return;
        setRows(loaded);
        setError(undefined);
      })
      .catch(() => {
        if (request === latestRequest.current) setError("Please try again.");
      });
  }, [type]);

  useFocusEffect(reload);

  // Rows of the other type are never shown while these load.
  const categories = rows?.every((row) => row.type === type) ? rows : undefined;

  return { categories, error };
}
