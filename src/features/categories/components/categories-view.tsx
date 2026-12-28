import { useState, type ComponentProps } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { CategoryIcon } from "@/components/ui/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import type { Category, EntryType } from "@/features/transactions/types";
import { useTheme } from "@/theme/theme-provider";
import { useCategoryList } from "../hooks/use-category-list";
import { SubcategorySheet, type SubcategoryTarget } from "./subcategory-sheet";

const TYPES = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
] as const;

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

type IoniconName = ComponentProps<typeof Ionicons>["name"];

function RowButton({
  icon,
  label,
  onPress,
}: {
  icon: IoniconName;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center"
    >
      <Ionicons name={icon} size={20} color={colors.textSecondary} />
    </PressableScale>
  );
}

type GroupProps = {
  category: Category;
  subcategories: Category[];
  /** Left out for a built-in category, which can't be changed. */
  onEdit?: () => void;
  onAdd: () => void;
  onSelect: (subcategory: Category) => void;
};

/** A category and, under it, its subcategories. */
function Group({ category, subcategories, onEdit, onAdd, onSelect }: GroupProps) {
  const { colors } = useTheme();

  return (
    <View>
      <View className="min-h-14 flex-row items-center gap-3">
        <CategoryIcon icon={category.icon} color={category.color} />
        <Text numberOfLines={1} className="flex-1 text-base font-semibold text-text-primary">
          {category.name}
        </Text>
        <View className="flex-row">
          {onEdit ? (
            <RowButton icon="pencil" label={`Edit ${category.name}`} onPress={onEdit} />
          ) : null}
          <RowButton
            icon="add"
            label={`Add a subcategory to ${category.name}`}
            onPress={onAdd}
          />
        </View>
      </View>

      {subcategories.map((subcategory) => (
        <PressableScale
          key={subcategory.id}
          onPress={() => onSelect(subcategory)}
          accessibilityRole="button"
          accessibilityLabel={`${subcategory.name}, under ${category.name}${subcategory.isHidden ? ", hidden" : ""}`}
          accessibilityHint="Edits this subcategory"
          className="min-h-11 flex-row items-center gap-3"
        >
          {/* As wide as the icon above, so the names line up. */}
          <View className="w-12" />
          <Text
            numberOfLines={1}
            className={`flex-1 text-sm ${subcategory.isHidden ? "text-text-tertiary" : "text-text-secondary"}`}
          >
            {subcategory.name}
          </Text>
          {subcategory.isHidden ? (
            <Text className="text-xs text-text-tertiary">Hidden</Text>
          ) : null}
          <View className="w-11 items-center">
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

type CategoriesViewProps = {
  onBack: () => void;
  onAdd: (type: EntryType) => void;
  onSelect: (id: string) => void;
};

/**
 * The user's own categories, which can be changed, over the built-in ones, each
 * with its subcategories.
 */
export function CategoriesView({ onBack, onAdd, onSelect }: CategoriesViewProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<EntryType>("expense");
  const { categories, subcategories, error, reload } = useCategoryList(type);
  const [target, setTarget] = useState<SubcategoryTarget | null>(null);
  const own = categories?.filter((category) => !category.isDefault) ?? [];
  const builtIn = categories?.filter((category) => category.isDefault) ?? [];

  function renderGroup(category: Category, onEdit?: () => void) {
    return (
      <Group
        key={category.id}
        category={category}
        subcategories={subcategories.filter((item) => item.parentCategoryId === category.id)}
        onEdit={onEdit}
        onAdd={() => setTarget({ parent: category })}
        onSelect={(subcategory) => setTarget({ parent: category, subcategory })}
      />
    );
  }

  return (
    <>
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 20,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <ScreenHeader title="Categories" onBack={onBack} />
          </View>
          <IconButton icon="add" label="Add category" onPress={() => onAdd(type)} />
        </View>

        <SegmentedControl
          accessibilityLabel="Category type"
          options={TYPES}
          value={type}
          onChange={setType}
        />

        {error ? (
          <EmptyState title="Couldn't load categories" description={error} />
        ) : !categories ? (
          <LoadingState />
        ) : (
          <>
            <View className="gap-1">
              <Text accessibilityRole="header" className={LABEL_CLASS}>
                Yours
              </Text>
              {own.length ? (
                own.map((category) => renderGroup(category, () => onSelect(category.id)))
              ) : (
                <Text className="py-2 text-sm text-text-tertiary">
                  Tap + at the top to add your own.
                </Text>
              )}
            </View>

            <View className="gap-1">
              <Text accessibilityRole="header" className={LABEL_CLASS}>
                Built-in
              </Text>
              {builtIn.map((category) => renderGroup(category))}
            </View>
          </>
        )}
      </ScrollView>

      <SubcategorySheet target={target} onClose={() => setTarget(null)} onSaved={reload} />
    </>
  );
}
