import { ScrollView, View } from "react-native";
import { PressableScale, Text } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import type { Category } from "../types";

type SubcategoryPickerProps = {
  /** Every subcategory of the entry type, whatever its category. */
  subcategories: Category[];
  /** The chosen category. */
  category: Category | undefined;
  value: string | null;
  onChange: (id: string | null) => void;
};

/**
 * The chosen category's subcategories, under the category row. Picking one is
 * optional; a second tap takes it off.
 */
export function SubcategoryPicker({
  subcategories,
  category,
  value,
  onChange,
}: SubcategoryPickerProps) {
  const { colors } = useTheme();

  if (!subcategories.length) return null;

  const color = category?.color ?? colors.primary;
  const options = subcategories.filter((item) => item.parentCategoryId === category?.id);

  return (
    // Holds its room when empty, so picking a category doesn't move the screen.
    <View className="h-9">
      <ScrollView
        key={category?.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel="Subcategory"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {options.map((option) => {
          const selected = option.id === value;

          return (
            <PressableScale
              key={option.id}
              onPress={() => onChange(selected ? null : option.id)}
              accessibilityRole="button"
              accessibilityLabel={option.name}
              accessibilityState={{ selected }}
              hitSlop={4}
              className="h-9 justify-center px-4"
              style={{
                borderRadius: 18,
                borderWidth: 1.5,
                borderColor: selected ? color : colors.border,
                // "1F" adds transparency to the hex color.
                backgroundColor: selected ? `${color}1F` : "transparent",
              }}
            >
              <Text
                className={`text-sm ${selected ? "font-semibold text-text-primary" : "text-text-secondary"}`}
              >
                {option.name}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}
