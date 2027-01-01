import { useState, type ComponentProps } from "react";
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Text } from "./text";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { Divider } from "./divider";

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
  /** Title shown at the top of the list. Defaults to the label. */
  dialogTitle?: string;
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
  dialogTitle,
  tone = "surface",
  disabled = false,
}: SelectProps<T>) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const { height } = useWindowDimensions();

  const selected = options.find((option) => option.value === value);
  const title = dialogTitle ?? label ?? placeholder;

  function handleSelect(next: T) {
    onChange(next);
    setOpen(false);
  }

  return (
    <View className="gap-2">
      {label ? (
        <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        accessibilityValue={{ text: selected?.label ?? placeholder }}
        accessibilityState={{ expanded: open, disabled }}
        className={[
          "min-h-12 flex-row items-center justify-between rounded-xl border px-4 py-3",
          tone === "background" ? "bg-background" : "bg-surface",
          error ? "border-expense" : open ? "border-primary-text" : "border-border",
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
          <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />
        )}
      </Pressable>

      {error ? (
        <Text className="text-xs text-expense">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-text-tertiary">{helperText}</Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        {/* Colors are inline because a Modal renders outside the normal tree. */}
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setOpen(false)}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: colors.overlay,
            }}
          />

          <View
            accessibilityViewIsModal
            style={{
              width: "100%",
              maxWidth: 360,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              overflow: "hidden",
            }}
          >
            <Text
              style={{
                paddingHorizontal: 20,
                paddingTop: 18,
                paddingBottom: 12,
                fontSize: 16,
                fontWeight: "700",
                color: colors.textPrimary,
              }}
            >
              {title}
            </Text>

            {/* Long lists, such as categories, scroll inside the dialog. */}
            <ScrollView style={{ maxHeight: height * 0.6 }} bounces={false}>
            {options.map((option) => {
              const isSelected = option.value === value;

              return (
                <View key={option.value}>
                  <Divider style={{ backgroundColor: colors.border }} />

                  <Pressable
                    onPress={() => handleSelect(option.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => ({
                      minHeight: 52,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingHorizontal: 20,
                      backgroundColor: pressed
                        ? colors.surfaceSecondary
                        : "transparent",
                    })}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                      {option.icon ? (
                        <Ionicons
                          name={option.icon}
                          size={22}
                          color={isSelected ? colors.primaryText : colors.textSecondary}
                          style={{ marginRight: 12 }}
                        />
                      ) : null}

                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: isSelected ? "600" : "400",
                          color: colors.textPrimary,
                        }}
                      >
                        {option.label}
                      </Text>
                    </View>

                    {isSelected ? (
                      <Ionicons name="checkmark" size={20} color={colors.primaryText} />
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
