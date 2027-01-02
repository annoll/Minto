import type { ComponentProps } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "./text";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { Dropdown, DropdownOption } from "./dropdown";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Optional icon shown before the label. */
  icon?: ComponentProps<typeof Ionicons>["name"];
};

type SelectProps<T extends string> = {
  label?: string;
  value: T | null;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  /** Use "background" when the select sits on a surface-colored card. */
  tone?: "surface" | "background";
  /** Shows the value dimmed and can't be opened. */
  disabled?: boolean;
};

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = "Select an option",
  error,
  helperText,
  tone = "surface",
  disabled = false,
}: SelectProps<T>) {
  const { colors } = useTheme();

  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-2">
      {label ? (
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </Text>
      ) : null}

      <Dropdown
        trigger={(open, isOpen) => (
          <Pressable
            onPress={open}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label ?? placeholder}
            accessibilityValue={{ text: selected?.label ?? placeholder }}
            accessibilityState={{ expanded: isOpen, disabled }}
            className={[
              "min-h-12 flex-row items-center justify-between rounded-xl border px-4 py-3",
              tone === "background" ? "bg-background" : "bg-surface",
              error ? "border-expense" : isOpen ? "border-primary-text" : "border-border",
              disabled ? "opacity-60" : "",
            ].join(" ")}
          >
            {selected?.icon ? (
              <Ionicons
                name={selected.icon}
                size={20}
                color={colors.textSecondary}
                style={{ marginRight: 10 }}
              />
            ) : null}

            <Text
              numberOfLines={1}
              className={[
                "mr-3 flex-1 text-base",
                selected ? "text-text-primary" : "text-text-tertiary",
              ].join(" ")}
            >
              {selected?.label ?? placeholder}
            </Text>

            {disabled ? null : (
              <Ionicons
                name={isOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.textTertiary}
              />
            )}
          </Pressable>
        )}
      >
        {(close) => (
          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            {options.map((option) => (
              <DropdownOption
                key={option.value}
                label={option.label}
                icon={option.icon}
                selected={option.value === value}
                onPress={() => {
                  onChange(option.value);
                  close();
                }}
              />
            ))}
          </ScrollView>
        )}
      </Dropdown>

      {error ? (
        <Text className="text-xs text-expense">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-text-tertiary">{helperText}</Text>
      ) : null}
    </View>
  );
}
