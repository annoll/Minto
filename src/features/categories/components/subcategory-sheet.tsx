import { useRef, useState } from "react";
import { Keyboard, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { EntryMessage } from "@/features/transactions/components/entry-message";
import type { Category } from "@/features/transactions/types";
import { createId } from "@/lib/utils";
import {
  CATEGORY_NAME_LIMIT,
  CategoryRuleError,
  createSubcategory,
  renameSubcategory,
  setSubcategoryHidden,
} from "../services/category-service";

export type SubcategoryTarget = {
  parent: Category;
  /** Left out for a new one. */
  subcategory?: Category;
};

type SubcategorySheetProps = {
  /** What is being added or changed, or null while the sheet is closed. */
  target: SubcategoryTarget | null;
  onClose: () => void;
  onSaved: () => void;
};

/** Names a subcategory, and hides or shows one. */
export function SubcategorySheet({ target, onClose, onSaved }: SubcategorySheetProps) {
  const toast = useToast();
  // Kept while the sheet slides away.
  const [shown, setShown] = useState<SubcategoryTarget | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);

  if (target && target !== shown) {
    setShown(target);
    setName(target.subcategory?.name ?? "");
    setError(undefined);
    setIsSaving(false);
  }

  const subcategory = shown?.subcategory;

  function close() {
    Keyboard.dismiss();
    onClose();
  }

  async function run(action: () => Promise<void>, message: string) {
    if (isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);
    setError(undefined);

    try {
      await action();
      toast.success({ title: message });
      onSaved();
      close();
    } catch (reason) {
      setIsSaving(false);
      setError(
        reason instanceof CategoryRuleError
          ? reason.message
          : "Couldn't save. Please try again.",
      );
    } finally {
      isBusy.current = false;
    }
  }

  function submit() {
    if (!shown || !name.trim() || isSaving) return;

    run(
      () =>
        subcategory
          ? renameSubcategory(subcategory.id, name)
          : createSubcategory({ id: createId("cat"), parentId: shown.parent.id, name }),
      subcategory ? "Subcategory saved" : "Subcategory added",
    );
  }

  return (
    <BottomSheet visible={target !== null} onClose={close}>
      {shown ? (
        <View className="gap-4">
          <View className="flex-row items-center gap-3">
            <CategoryIcon icon={shown.parent.icon} color={shown.parent.color} />
            <View className="flex-1">
              <Text accessibilityRole="header" className="text-lg font-bold text-text-primary">
                {subcategory ? "Edit subcategory" : "New subcategory"}
              </Text>
              <Text className="text-xs text-text-secondary">Under {shown.parent.name}</Text>
            </View>
          </View>

          <Input
            tone="background"
            label="Name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setError(undefined);
            }}
            placeholder="e.g. Groceries"
            maxLength={CATEGORY_NAME_LIMIT}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <EntryMessage error={error} />

          <View className="gap-1">
            <Button
              title={subcategory ? "Save changes" : "Add subcategory"}
              size="lg"
              className="rounded-2xl"
              disabled={!name.trim()}
              loading={isSaving}
              onPress={submit}
            />
            {subcategory ? (
              <Button
                title={subcategory.isHidden ? "Show again" : "Hide"}
                variant="ghost"
                disabled={isSaving}
                onPress={() =>
                  run(
                    () => setSubcategoryHidden(subcategory.id, !subcategory.isHidden),
                    subcategory.isHidden ? "Subcategory shown" : "Subcategory hidden",
                  )
                }
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}
