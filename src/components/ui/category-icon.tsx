import { View } from "react-native";
import { Text } from "./text";

type CategoryIconProps = {
  icon: string;
  color?: string;
  backgroundColor?: string;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: {
    container: "h-9 w-9 rounded-xl",
    icon: "text-base",
  },
  md: {
    container: "h-11 w-11 rounded-2xl",
    icon: "text-xl",
  },
  lg: {
    container: "h-14 w-14 rounded-2xl",
    icon: "text-2xl",
  },
};

export function CategoryIcon({
  icon,
  color,
  backgroundColor,
  size = "md",
}: CategoryIconProps) {
  return (
    <View
      className={[
        "items-center justify-center",
        sizes[size].container,
        !backgroundColor ? "bg-primary-subtle" : "",
      ].join(" ")}
      style={backgroundColor ? { backgroundColor } : undefined}
    >
      <Text
        className={sizes[size].icon}
        style={color ? { color } : undefined}
      >
        {icon}
      </Text>
    </View>
  );
}
