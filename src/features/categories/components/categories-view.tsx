import { useState } from "react";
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

const TYPES = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
] as const;

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

/** One category. Without `onPress` it is only shown. */
function Row({ category, onPress }: { category: Category; onPress?: () => void }) {
  const { colors } = useTheme();
  const content = (
    <>
      <CategoryIcon icon={category.icon} color={category.color} />
      <Text numberOfLines={1} className="flex-1 text-base font-semibold text-text-primary">
        {category.name}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <View accessible className="min-h-14 flex-row items-center gap-3">
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      accessibilityHint="Edits this category"
      className="min-h-14 flex-row items-center gap-3"
    >
      {content}
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </PressableScale>
  );
}

type CategoriesViewProps = {
  onBack: () => void;
  onAdd: (type: EntryType) => void;
  onSelect: (id: string) => void;
};

/** The user's own categories, which can be changed, over the built-in ones. */
export function CategoriesView({ onBack, onAdd, onSelect }: CategoriesViewProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<EntryType>("expense");
  const { categories, error } = useCategoryList(type);
  const own = categories?.filter((category) => !category.isDefault) ?? [];
  const builtIn = categories?.filter((category) => category.isDefault) ?? [];

  return (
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
              own.map((category) => (
                <Row
                  key={category.id}
                  category={category}
                  onPress={() => onSelect(category.id)}
                />
              ))
            ) : (
              <Text className="py-2 text-sm text-text-tertiary">
                Tap + to add your own.
              </Text>
            )}
          </View>

          <View className="gap-1">
            <Text accessibilityRole="header" className={LABEL_CLASS}>
              Built-in
            </Text>
            {builtIn.map((category) => (
              <Row key={category.id} category={category} />
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
