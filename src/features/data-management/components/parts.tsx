/** Small pieces shared by the Data & backup screens. */
import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";

/** A titled group of content. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text
        accessibilityRole="header"
        className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Lines of "label: value" on one card. */
export function SummaryList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <View className="gap-3 rounded-2xl bg-surface p-4">
      {rows.map((row) => (
        <View key={row.label} accessible className="flex-row justify-between gap-4">
          <Text className="text-sm text-text-secondary">{row.label}</Text>
          <Text className="flex-1 text-right text-sm font-semibold text-text-primary">
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

type NoticeProps = {
  children: ReactNode;
  icon?: ComponentProps<typeof Ionicons>["name"];
  tone?: "info" | "warning" | "danger";
};

/** A short note with an icon, for things to know before acting. */
export function Notice({
  children,
  icon = "information-circle-outline",
  tone = "info",
}: NoticeProps) {
  const { colors } = useTheme();
  const color = {
    info: colors.textSecondary,
    warning: colors.warning,
    danger: colors.expense,
  }[tone];

  return (
    <View className="flex-row gap-3 rounded-2xl bg-surface-secondary p-4">
      <Ionicons name={icon} size={20} color={color} />
      <Text className="flex-1 text-sm leading-5 text-text-primary">{children}</Text>
    </View>
  );
}
