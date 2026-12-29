import { useState } from "react";
import { View } from "react-native";
import { CategoryIcon } from "@/components/ui/category-icon";
import { LoadingState } from "@/components/ui/loading-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useCategoryList } from "@/features/categories/hooks/use-category-list";
import type { EntryType } from "@/features/transactions/types";
import { PanelAction, PanelNote, PanelRow } from "./panel";

const TYPES = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
] as const;

type CategoriesPanelProps = {
  onSelect: (id: string) => void;
  onManage: () => void;
};

/** The categories of one type. Only the user's own open for editing. */
export function CategoriesPanel({ onSelect, onManage }: CategoriesPanelProps) {
  const [type, setType] = useState<EntryType>("expense");
  const { categories, subcategories, error } = useCategoryList(type);

  return (
    <View className="gap-2">
      <SegmentedControl
        accessibilityLabel="Category type"
        options={TYPES}
        value={type}
        onChange={setType}
      />

      {error ? (
        <PanelNote>Couldn&apos;t load your categories.</PanelNote>
      ) : !categories ? (
        <LoadingState />
      ) : (
        <View>
          {/* The user's own come first. */}
          {[...categories]
            .sort((a, b) => Number(a.isDefault) - Number(b.isDefault))
            .map((category) => {
              const count = subcategories.filter(
                (item) => item.parentCategoryId === category.id && !item.isHidden,
              ).length;

              return (
                <PanelRow
                  key={category.id}
                  leading={
                    <CategoryIcon icon={category.icon} color={category.color} size="sm" />
                  }
                  title={category.name}
                  subtitle={
                    count ? `${count} ${count === 1 ? "subcategory" : "subcategories"}` : undefined
                  }
                  value={category.isDefault ? "Built-in" : undefined}
                  valueClassName="text-text-tertiary"
                  onPress={category.isDefault ? undefined : () => onSelect(category.id)}
                />
              );
            })}
        </View>
      )}

      <PanelAction title="Manage categories" onPress={onManage} />
    </View>
  );
}
