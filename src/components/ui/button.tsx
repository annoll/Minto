import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, type PressableProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { Text } from "./text";

/** "danger" is for actions that destroy data. */
type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = PressableProps & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** An Ionicons name, shown before the title. */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** Fully rounded ends instead of rounded corners. */
  pill?: boolean;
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
  pill = false,
  className,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  // Matches the title color of each variant.
  const iconColors: Record<ButtonVariant, string> = {
    primary: colors.onPrimary,
    secondary: colors.textPrimary,
    outline: colors.textPrimary,
    ghost: colors.primaryText,
    danger: "#FFFFFF",
  };
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={[
        "flex-row items-center justify-center gap-1.5",
        pill ? "rounded-full" : "rounded-xl",
        variants[variant],
        sizes[size],
        isDisabled ? "opacity-50" : "active:opacity-80",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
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
            <Ionicons name={icon} size={16} color={iconColors[variant]} />
          ) : null}
          <Text
            className={[
              "font-semibold",
              textVariants[variant],
              textSizes[size],
            ].join(" ")}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
