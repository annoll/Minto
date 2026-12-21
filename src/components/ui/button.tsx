import { ActivityIndicator, Pressable, type PressableProps } from "react-native";
import { Text } from "./text";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = PressableProps & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary",
  secondary: "bg-surface-secondary",
  outline: "border border-border-strong bg-transparent",
  ghost: "bg-transparent",
};

const textVariants: Record<ButtonVariant, string> = {
  primary: "text-on-primary",
  secondary: "text-text-primary",
  outline: "text-text-primary",
  ghost: "text-primary",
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
  className,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={[
        "flex-row items-center justify-center rounded-xl",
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
          color={variant === "primary" ? "#FFFFFF" : "#16A36A"}
        />
      ) : (
        <Text
          className={[
            "font-semibold",
            textVariants[variant],
            textSizes[size],
          ].join(" ")}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
