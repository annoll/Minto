import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressableScale, Text } from "@/components/ui";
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
        const color = category.color ?? colors.primary;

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
              <View
                className="h-12 w-12 items-center justify-center rounded-2xl"
                // Category colors are six-digit hex, so this adds transparency.
                style={{ backgroundColor: `${color}26` }}
              >
                <Ionicons
                  name={(category.icon ?? "grid") as ComponentProps<typeof Ionicons>["name"]}
                  size={22}
                  color={color}
                />
              </View>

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
