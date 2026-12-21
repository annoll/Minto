import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { fontFamily } from "../../theme/tokens";
import { Text } from "./text";

type MoneyInputProps = Omit<TextInputProps, "keyboardType"> & {
  label?: string;
  error?: string;
  helperText?: string;
  currencySymbol?: string;
};

export function MoneyInput({
  label,
  error,
  helperText,
  currencySymbol = "₱",
  onChangeText,
  onFocus,
  onBlur,
  ...props
}: MoneyInputProps) {
  const [focused, setFocused] = useState(false);

  function handleChange(value: string) {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    const formatted =
      parts.length > 1
        ? `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}`
        : cleaned;

    onChangeText?.(formatted);
  }

  return (
    <View className="gap-2">
      {label ? (
        <Text className="text-sm font-medium text-text-primary">
          {label}
        </Text>
      ) : null}

      <View
        className={[
          "min-h-14 flex-row items-center rounded-xl border bg-surface px-4",
          error
            ? "border-expense"
            : focused
              ? "border-primary"
              : "border-border",
        ].join(" ")}
      >
        <Text className="mr-2 text-lg font-semibold text-text-secondary">
          {currencySymbol}
        </Text>

        <TextInput
          {...props}
          keyboardType="decimal-pad"
          onChangeText={handleChange}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor="#748078"
          style={{ fontFamily: fontFamily.semibold, fontWeight: "normal" }}
          className="min-h-12 flex-1 py-3 text-lg text-text-primary"
        />
      </View>

      {error ? (
        <Text className="text-xs text-expense">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-text-tertiary">{helperText}</Text>
      ) : null}
    </View>
  );
}
