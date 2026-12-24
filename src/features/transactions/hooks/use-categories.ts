import { useEffect, useState } from "react";
import { listCategories } from "../services/transaction-service";
import type { Category, EntryType } from "../types";

/** The categories to choose from for one entry type. */
export function useCategories(type: EntryType) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;

    listCategories(type)
      .then((rows) => {
        if (!active) return;
        setCategories(rows);
        setError(undefined);
      })
      .catch(() => {
        if (active) setError("Couldn't load categories.");
      });

    return () => {
      active = false;
    };
  }, [type]);

  // Rows of the previous type are never offered while the new ones load.
  return { categories: categories.filter((item) => item.type === type), error };
}
