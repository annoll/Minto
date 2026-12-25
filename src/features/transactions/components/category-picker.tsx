import { useRef, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";
import { CategoryIcon, PressableScale, Text } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import type { Category } from "../types";

type CategoryPickerProps = {
  categories: Category[];
  value: string | null;
  onChange: (id: string) => void;
};

/** A swipeable row of category pills; one can be selected. */
export function CategoryPicker({ categories, value, onChange }: CategoryPickerProps) {
  const { colors } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Only a choice made before the pills appear is scrolled to, not a tap.
  const initial = useRef(value);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      // A ScrollView grows by default, which would stretch the pills.
      style={{ flexGrow: 0 }}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="radiogroup"
      accessibilityLabel="Category"
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8, alignItems: "center" }}
    >
      {categories.map((category) => {
        const selected = category.id === value;
        const color = category.color ?? colors.primary;

        return (
          <View
            key={category.id}
            onLayout={(event) => {
              if (category.id !== initial.current) return;
              initial.current = null;
              scrollRef.current?.scrollTo({
                x: event.nativeEvent.layout.x - 20,
                animated: false,
              });
            }}
          >
            <PressableScale
              onPress={() => onChange(category.id)}
              accessibilityRole="radio"
              accessibilityLabel={category.name}
              accessibilityState={{ selected }}
              className="flex-row items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4"
              style={{
                borderWidth: 1.5,
                borderColor: selected ? color : "transparent",
                // "1F" adds transparency to the hex color.
                backgroundColor: selected ? `${color}1F` : colors.surface,
              }}
            >
              <CategoryIcon icon={category.icon} color={category.color} size="sm" />

              <Text
                className={[
                  "text-sm font-semibold",
                  selected ? "text-text-primary" : "text-text-secondary",
                ].join(" ")}
              >
                {category.name}
              </Text>
            </PressableScale>
          </View>
        );
      })}
    </ScrollView>
  );
}
