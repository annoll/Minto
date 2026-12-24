import { View } from "react-native";
import { CategoryIcon, PressableScale, Text } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import type { Category } from "../types";

type CategoryPickerProps = {
  categories: Category[];
  value: string | null;
  onChange: (id: string) => void;
};

/** A four-column grid of category icons; one can be selected. */
export function CategoryPicker({ categories, value, onChange }: CategoryPickerProps) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Category"
      className="flex-row flex-wrap"
    >
      {categories.map((category) => {
        const selected = category.id === value;

        return (
          <View key={category.id} className="w-1/4 p-1">
            <PressableScale
              onPress={() => onChange(category.id)}
              accessibilityRole="radio"
              accessibilityLabel={category.name}
              accessibilityState={{ selected }}
              className="items-center gap-1.5 rounded-2xl py-2"
              style={{
                borderWidth: 1.5,
                borderColor: selected ? colors.primary : "transparent",
                backgroundColor: selected ? colors.primarySubtle : "transparent",
              }}
            >
              <CategoryIcon icon={category.icon} color={category.color} />

              <Text
                numberOfLines={1}
                className={[
                  "px-1 text-xs",
                  selected ? "font-semibold text-text-primary" : "text-text-secondary",
                ].join(" ")}
              >
                {category.name}
              </Text>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}
