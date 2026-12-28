import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import type { Category, EntryType } from "@/features/transactions/types";
import { createId } from "@/lib/utils";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../data/category-appearance";
import {
  CategoryRuleError,
  createCategory,
  getCategory,
  removeCategory,
  updateCategory,
} from "../services/category-service";

type Draft = {
  type?: EntryType;
  name?: string;
  icon?: string;
  color?: string;
};

/**
 * The fields of a new category, or of the one with `categoryId`. `onDone`
 * closes the screen.
 */
export function useCategoryForm(
  categoryId: string | undefined,
  initialType: EntryType,
  onDone: () => void,
) {
  const toast = useToast();
  // `null` is a category that isn't there.
  const [category, setCategory] = useState<Category | null>();
  const [draft, setDraft] = useState<Draft>({});
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  useEffect(() => {
    if (!categoryId) return;

    getCategory(categoryId)
      .then((row) => setCategory(row && !row.isHidden && !row.isDefault ? row : null))
      .catch(() => setError("Couldn't load your category."));
  }, [categoryId]);

  const type = draft.type ?? category?.type ?? initialType;
  const name = draft.name ?? category?.name ?? "";
  const icon = draft.icon ?? category?.icon ?? CATEGORY_ICONS[0].icon;
  const color = draft.color ?? category?.color ?? CATEGORY_COLORS[0].color;
  const isReady = !categoryId || !!category;
  const canSubmit = isReady && !!name.trim() && !isSaving;

  function change(next: Draft) {
    setDraft((current) => ({ ...current, ...next }));
    setError(undefined);
  }

  async function run(action: () => Promise<void>, message: string) {
    // The ref stops a second tap before the button has had time to disable.
    if (isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);
    setError(undefined);

    try {
      await action();
      toast.success({ title: message });
      onDone();
    } catch (reason) {
      setError(
        reason instanceof CategoryRuleError
          ? reason.message
          : "Couldn't save. Please try again.",
      );
      isBusy.current = false;
      setIsSaving(false);
    }
  }

  function submit() {
    if (!canSubmit) return;
    const input = { name, icon, color };

    run(
      () =>
        categoryId
          ? updateCategory(categoryId, input)
          : createCategory({ ...input, type, id: createId("cat") }),
      categoryId ? "Category saved" : "Category added",
    );
  }

  function confirmRemove() {
    if (!categoryId) return;

    Alert.alert(
      "Delete this category?",
      "Past transactions keep its name. Its budgets and subcategories are removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => run(() => removeCategory(categoryId), "Category deleted"),
        },
      ],
      { cancelable: true },
    );
  }

  return {
    category,
    isReady,
    type,
    name,
    icon,
    color,
    change,
    error,
    canSubmit,
    isSaving,
    submit,
    confirmRemove,
  };
}
