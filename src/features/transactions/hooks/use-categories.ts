import { useEffect, useState } from "react";
import { listSubcategories } from "@/features/categories/services/category-service";
import { listCategories } from "../services/transaction-service";
import type { Category, EntryType } from "../types";

/**
 * The categories to choose from for one entry type. `keepId` is offered even
 * if it was removed, for an entry that already has it.
 */
export function useCategories(type: EntryType, keepId?: string | null) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;

    listCategories(type, undefined, { keepId })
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
  }, [type, keepId]);

  // Rows of the previous type are never offered while the new ones load.
  return { categories: categories.filter((item) => item.type === type), error };
}

/**
 * All subcategories of one entry type that can be picked, plus `keepId` even if
 * hidden. None while loading, or if they can't be loaded.
 */
export function useSubcategories(type: EntryType, keepId?: string | null) {
  const [rows, setRows] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;

    listSubcategories(type)
      .then((loaded) => {
        if (active) setRows(loaded);
      })
      .catch(() => {
        if (active) setRows([]);
      });

    return () => {
      active = false;
    };
  }, [type]);

  return rows.filter(
    (row) => row.type === type && (!row.isHidden || row.id === keepId),
  );
}
