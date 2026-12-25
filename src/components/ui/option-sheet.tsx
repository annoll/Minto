import { ScrollView, View, useWindowDimensions } from "react-native";
import { BottomSheet } from "./bottom-sheet";
import { FilterChip } from "./filter-chip";
import { Text } from "./text";

export type Option<T> = { value: T; label: string };

type OptionSheetProps<T> = {
  visible: boolean;
  title: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  onClose: () => void;
};

/** A bottom sheet of chips to pick one from. Picking closes it. */
export function OptionSheet<T>({
  visible,
  title,
  options,
  value,
  onChange,
  onClose,
}: OptionSheetProps<T>) {
  const { height } = useWindowDimensions();

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text className="mb-3 text-lg font-bold text-text-primary">{title}</Text>

      {/* The sheet doesn't scroll by itself, and this list can grow long. */}
      <ScrollView
        style={{ maxHeight: height * 0.5 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row flex-wrap gap-2">
          {options.map((option) => (
            <FilterChip
              key={String(option.value)}
              label={option.label}
              selected={option.value === value}
              onPress={() => {
                onChange(option.value);
                onClose();
              }}
            />
          ))}
        </View>
      </ScrollView>
    </BottomSheet>
  );
}
