import { useState, type ComponentProps } from "react";
import { ActivityIndicator, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "../../theme/theme-provider";
import { PressableScale } from "./pressable-scale";
import { Text } from "./text";

/** "danger" is for actions that destroy data. */
type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** An Ionicons name, shown before the title. */
  icon?: ComponentProps<typeof Ionicons>["name"];
};

/** How dark the raised bottom edge is. Variants without one stay flat. */
const edges: Partial<Record<ButtonVariant, number>> = {
  primary: 0.18,
  secondary: 0.08,
  danger: 0.28,
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary",
  secondary: "bg-surface-secondary",
  outline: "border border-border-strong bg-transparent",
  ghost: "bg-transparent",
  // The darker red keeps the white label readable in both themes.
  danger: "bg-[#A83232]",
};

const textVariants: Record<ButtonVariant, string> = {
  primary: "text-on-primary",
  secondary: "text-text-primary",
  outline: "text-text-primary",
  ghost: "text-primary-text",
  danger: "text-white",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3",
  md: "h-11 px-4",
  lg: "h-[52px] px-5",
};

const textSizes: Record<ButtonSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-base",
};

export function Button({
  title,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon,
  className,
  style,
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);
  // Matches the title color of each variant.
  const iconColors: Record<ButtonVariant, string> = {
    primary: colors.onPrimary,
    secondary: colors.textPrimary,
    outline: colors.textPrimary,
    ghost: colors.primaryText,
    danger: "#FFFFFF",
  };
  const isDisabled = Boolean(disabled) || loading;
  // A filled button that can't be used turns gray instead of fading. One that
  // is saving keeps its color.
  const isGray = Boolean(disabled) && !loading && variant in edges;
  const edge = isGray ? undefined : edges[variant];

  return (
    <PressableScale
      {...props}
      disabled={isDisabled}
      onPress={(event) => {
        if (variant === "primary") {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)?.catch(() => {});
        }
        onPress?.(event);
      }}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={[
        "flex-row items-center justify-center gap-1.5 rounded-full",
        isGray ? "bg-surface-secondary" : variants[variant],
        sizes[size],
        isGray ? "" : loading ? "opacity-70" : isDisabled ? "opacity-50" : edge ? "" : "active:opacity-70",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      // The edge is drawn inside, so it follows the shape and any color. The
      // label sits above it and sinks with it while pressed.
      style={[
        edge
          ? {
              boxShadow: `inset 0px ${pressed ? -1 : -4}px 0px rgba(0, 0, 0, ${edge})`,
              paddingBottom: pressed ? 0 : 3,
            }
          : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === "danger"
              ? "#FFFFFF"
              : variant === "primary"
                ? colors.onPrimary
                : colors.primaryText
          }
        />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={16} color={isGray ? colors.textTertiary : iconColors[variant]} />
          ) : null}
          <Text
            className={[
              "font-semibold",
              isGray ? "text-text-tertiary" : textVariants[variant],
              textSizes[size],
            ].join(" ")}
          >
            {title}
          </Text>
        </>
      )}
    </PressableScale>
  );
}
