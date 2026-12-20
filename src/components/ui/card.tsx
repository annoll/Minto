import { View, type ViewProps } from "react-native";

type CardProps = ViewProps & {
  variant?: "default" | "outlined" | "subtle";
};

const variants = {
  default: "bg-surface",
  outlined: "border border-border bg-surface",
  subtle: "bg-surface-secondary",
} as const;

export function Card({
  variant = "default",
  className,
  ...props
}: CardProps) {
  return (
    <View
      {...props}
      className={[
        "rounded-2xl p-4",
        variants[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
