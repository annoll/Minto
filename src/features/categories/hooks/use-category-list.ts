import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listCategories } from "@/features/transactions/services/transaction-service";
import type { Category, EntryType } from "@/features/transactions/types";
import { listSubcategories } from "../services/category-service";

/**
 * The categories and subcategories of one type, reloaded every time the screen
 * comes into focus. Undefined while loading.
 */
export function useCategoryList(type: EntryType) {
  const [data, setData] = useState<{ rows: Category[]; subcategories: Category[] }>();
  const [error, setError] = useState<string>();
  // Only the newest request may update the state.
  const latestRequest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latestRequest.current;

    Promise.all([listCategories(type), listSubcategories(type)])
      .then(([rows, subcategories]) => {
        if (request !== latestRequest.current) return;
        setData({ rows, subcategories });
        setError(undefined);
      })
      .catch(() => {
        if (request === latestRequest.current) setError("Please try again.");
      });
  }, [type]);

  useFocusEffect(reload);

  // Rows of the other type are never shown while these load.
  const isCurrent = !!data?.rows.every((row) => row.type === type);

  return {
    categories: isCurrent ? data?.rows : undefined,
    subcategories: isCurrent ? (data?.subcategories ?? []) : [],
    error,
    reload,
  };
}
