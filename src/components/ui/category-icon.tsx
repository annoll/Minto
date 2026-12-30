import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";

const sizes = {
  sm: { container: "h-9 w-9 rounded-full", icon: 18 },
  md: { container: "h-12 w-12 rounded-2xl", icon: 22 },
  lg: { container: "h-14 w-14 rounded-2xl", icon: 26 },
};

type CategoryIconProps = {
  /** An Ionicons name, as stored on a category. Defaults to "grid". */
  icon?: string | null;
  /** The category's six-digit hex color. The background is a tint of it. */
  color?: string | null;
  size?: keyof typeof sizes;
};

/** A category's icon in a tinted rounded square. */
export function CategoryIcon({ icon, color, size = "md" }: CategoryIconProps) {
  const { colors } = useTheme();

  return (
    <View
      className={[
        "items-center justify-center",
        sizes[size].container,
        color ? "" : "bg-primary-subtle",
      ].join(" ")}
      // "26" adds transparency to the hex color.
      style={color ? { backgroundColor: `${color}26` } : undefined}
    >
      <Ionicons
        name={(icon ?? "grid") as ComponentProps<typeof Ionicons>["name"]}
        size={sizes[size].icon}
        color={color ?? colors.primaryText}
      />
    </View>
  );
}
