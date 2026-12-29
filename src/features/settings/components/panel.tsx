import type { ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/theme/theme-provider";

type PanelRowProps = {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueClassName?: string;
  /** Left out for a row that opens nothing. */
  onPress?: () => void;
};

/** One budget, goal or category inside an open settings panel. */
export function PanelRow({
  leading,
  title,
  subtitle,
  value,
  valueClassName = "text-text-secondary",
  onPress,
}: PanelRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      scaleTo={0.98}
      accessible
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(", ")}
      className="min-h-12 flex-row items-center gap-3 py-1.5"
    >
      {leading}

      <View className="flex-1">
        <Text numberOfLines={1} className="text-sm font-semibold text-text-primary">
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="text-xs text-text-tertiary">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {value ? <Text className={`text-xs font-medium ${valueClassName}`}>{value}</Text> : null}

      {/* Kept without a chevron too, so the values line up. */}
      <View className="w-4 items-center">
        {onPress ? (
          <Ionicons name="chevron-forward" size={14} color={colors.textTertiary} />
        ) : null}
      </View>
    </PressableScale>
  );
}

/** The button under a panel's rows that opens the full screen. */
export function PanelAction({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Button title={title} variant="ghost" size="sm" className="self-start" onPress={onPress} />
  );
}

export function PanelNote({ children }: { children: string }) {
  return <Text className="py-2 text-sm text-text-tertiary">{children}</Text>;
}
