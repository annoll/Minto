import { useState, type Ref, type ComponentRef } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { fontFamily } from "../../theme/tokens";
import { Text } from "./text";

type InputProps = TextInputProps & {
  /** Passed on to the TextInput, to focus it from code. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label?: string;
  error?: string;
  helperText?: string;
  /** Use "background" when the input sits on a surface-colored card. */
  tone?: "surface" | "background";
};

export function Input({
  label,
  error,
  helperText,
  tone = "surface",
  className,
  style,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="gap-2">
      {label ? (
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </Text>
      ) : null}

      <TextInput
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholderTextColor="#748078"
        style={[{ fontFamily: fontFamily.regular }, style]}
        className={[
          "min-h-12 rounded-xl border px-4 py-3",
          tone === "background" ? "bg-background" : "bg-surface",
          "text-base text-text-primary",
          error
            ? "border-expense"
            : focused
              ? "border-primary-text"
              : "border-border",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      />

      {error ? (
        <Text className="text-xs text-expense">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-text-tertiary">{helperText}</Text>
      ) : null}
    </View>
  );
}
