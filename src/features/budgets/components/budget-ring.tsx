import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ProgressRing } from "@/components/ui/chart";
import { useTheme } from "@/theme/theme-provider";
import type { BudgetItem } from "../utils/budget-overview";

type BudgetRingProps = {
  item: BudgetItem;
  size?: number;
  thickness?: number;
  iconSize?: number;
};

/** A category's icon inside a ring of how much of its budget is used. */
export function BudgetRing({ item, size, thickness, iconSize = 28 }: BudgetRingProps) {
  const { colors } = useTheme();
  const { category, budget, progress, over } = item;
  const color = category.color ?? colors.primary;

  return (
    <View>
      <ProgressRing
        progress={progress}
        color={color}
        size={size}
        thickness={thickness}
        dashed={budget === null}
      >
        <Ionicons
          name={(category.icon ?? "grid") as ComponentProps<typeof Ionicons>["name"]}
          size={iconSize}
          color={color}
        />
      </ProgressRing>

      {/* The ring keeps the category's color, so going over gets its own mark. */}
      {over > 0 ? (
        <View
          className="h-[22px] w-[22px] items-center justify-center rounded-full"
          style={{ position: "absolute", top: -2, right: -4, backgroundColor: colors.expense }}
        >
          <Ionicons name="alert" size={14} color={colors.textInverse} />
        </View>
      ) : null}
    </View>
  );
}
