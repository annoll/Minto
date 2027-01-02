import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { toMonthKey } from "@/lib/utils/month";
import { useTheme } from "@/theme/theme-provider";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type MonthGridProps = {
  /** Month keys that can be picked, such as "2026-12". */
  months: string[];
  value: string | null;
  onChange: (month: string | null) => void;
};

/** "All time", then one year's months at a time. */
export function MonthGrid({ months, value, onChange }: MonthGridProps) {
  const { colors } = useTheme();
  const years = [...new Set(months.map((month) => Number(month.slice(0, 4))))].sort();
  const [year, setYear] = useState(() => Number((value ?? toMonthKey(Date.now())).slice(0, 4)));
  const index = years.indexOf(year);

  const arrow = (step: -1 | 1) => {
    const next = years[index + step];

    return (
      <Pressable
        onPress={() => next && setYear(next)}
        disabled={!next}
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? "Previous year" : "Next year"}
        className={`h-10 w-10 items-center justify-center rounded-full active:bg-surface-secondary ${next ? "" : "opacity-30"}`}
      >
        <Ionicons name={step < 0 ? "chevron-back" : "chevron-forward"} size={18} color={colors.textPrimary} />
      </Pressable>
    );
  };

  return (
    <View className="gap-1">
      <Pressable
        onPress={() => onChange(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: value === null }}
        className={`h-11 items-center justify-center rounded-2xl ${value === null ? "bg-primary-subtle" : "active:bg-surface-secondary"}`}
      >
        <Text className={`text-sm font-semibold ${value === null ? "text-primary-text" : "text-text-primary"}`}>
          All time
        </Text>
      </Pressable>

      <View className="flex-row items-center justify-between">
        {arrow(-1)}
        <Text className="text-sm font-bold text-text-primary">{year}</Text>
        {arrow(1)}
      </View>

      <View className="flex-row flex-wrap">
        {MONTHS.map((name, month) => {
          const key = `${year}-${String(month + 1).padStart(2, "0")}`;
          const selected = key === value;
          const available = months.includes(key);

          return (
            <Pressable
              key={key}
              onPress={() => onChange(key)}
              disabled={!available}
              accessibilityRole="button"
              accessibilityLabel={`${name} ${year}`}
              accessibilityState={{ selected, disabled: !available }}
              className="h-11 w-1/4 items-center justify-center"
            >
              <View className={`h-9 w-12 items-center justify-center rounded-full ${selected ? "bg-primary" : ""}`}>
                <Text
                  className={`text-sm ${
                    selected
                      ? "font-semibold text-on-primary"
                      : available
                        ? "font-semibold text-text-primary"
                        : "text-text-tertiary opacity-50"
                  }`}
                >
                  {name}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
