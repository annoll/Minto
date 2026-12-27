import type { ComponentProps } from "react";
import { useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { GOAL_ICONS, type GoalIcon } from "../data/goal-icons";

const GAP = 8;

type GoalIconSheetProps = {
  visible: boolean;
  selected: GoalIcon;
  onSelect: (icon: GoalIcon) => void;
  onClose: () => void;
};

/** The icons a goal can have, five to a row. Picking one closes the sheet. */
export function GoalIconSheet({ visible, selected, onSelect, onClose }: GoalIconSheetProps) {
  const { width } = useWindowDimensions();
  // Inside the sheet's padding.
  const cellWidth = Math.floor((width - 40 - GAP * 4) / 5);

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-3">
        <Text className="text-lg font-bold text-text-primary">Choose an icon</Text>
        <View className="flex-row flex-wrap" style={{ gap: GAP }}>
          {GOAL_ICONS.map((option) => {
            const isSelected = option.icon === selected;

            return (
              <PressableScale
                key={option.icon}
                onPress={() => {
                  onSelect(option.icon);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: isSelected }}
                className="h-14 items-center justify-center rounded-2xl"
                style={{
                  width: cellWidth,
                  backgroundColor: `${option.color}26`,
                  borderWidth: 2,
                  borderColor: isSelected ? option.color : "transparent",
                }}
              >
                <Ionicons
                  name={option.icon as ComponentProps<typeof Ionicons>["name"]}
                  size={24}
                  color={option.color}
                />
              </PressableScale>
            );
          })}
        </View>
      </View>
    </BottomSheet>
  );
}
