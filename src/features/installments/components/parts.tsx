/** Small pieces the installment screens share. */
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { formatDate } from "@/lib/utils/format-date";
import { useTheme } from "@/theme/theme-provider";
import type { ItemStatus } from "../services/item-status";

export const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

type ScreenProps = {
  title: string;
  onBack: () => void;
  /** Buttons at the right of the title. */
  actions?: ReactNode;
  children: ReactNode;
};

export function Screen({ title, onBack, actions, children }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 20,
        gap: 16,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <ScreenHeader title={title} onBack={onBack} />
        </View>
        {actions}
      </View>
      {children}
    </ScrollView>
  );
}

const STATUS: Record<ItemStatus, string> = {
  upcoming: "Upcoming",
  billed: "Billed",
  partial: "Partly paid",
  overdue: "Overdue",
  paid: "Paid",
  waived: "Waived",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  const { colors } = useTheme();
  const color = {
    upcoming: colors.textTertiary,
    billed: colors.textSecondary,
    partial: colors.warning,
    overdue: colors.expense,
    paid: colors.primaryText,
    waived: colors.textTertiary,
  }[status];

  return (
    <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: `${color}22` }}>
      <Text className="text-xs font-semibold" style={{ color }}>
        {STATUS[status]}
      </Text>
    </View>
  );
}

/** One segment per payment. Only a fully paid one turns green. */
export function ProgressSegments({ items }: { items: readonly { status: ItemStatus }[] }) {
  const { colors } = useTheme();
  const paid = items.filter((item) => item.status === "paid").length;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${paid} of ${items.length} payments paid`}
      className="flex-row"
      // Long plans have no room for wide gaps.
      style={{ gap: items.length > 24 ? 1 : 4 }}
    >
      {items.map((item, index) => (
        <View
          key={index}
          className="h-2 flex-1 rounded-full"
          style={{ backgroundColor: item.status === "paid" ? colors.primary : colors.border }}
        />
      ))}
    </View>
  );
}

type DatePillProps = {
  label: string;
  value: number;
  onChange: (time: number) => void;
  minimum?: number;
  maximum?: number;
};

/** A date that opens Android's date dialog. */
export function DatePill({ label, value, onChange, minimum, maximum }: DatePillProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-2">
      <Text className={LABEL_CLASS}>{label}</Text>
      <PressableScale
        onPress={() =>
          DateTimePickerAndroid.open({
            mode: "date",
            value: new Date(value),
            ...(minimum ? { minimumDate: new Date(minimum) } : {}),
            ...(maximum ? { maximumDate: new Date(maximum) } : {}),
            onValueChange: (_event, day) => onChange(day.getTime()),
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDate(value)}`}
        className="h-12 flex-row items-center gap-2 rounded-xl border border-border bg-surface px-4"
      >
        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
        <Text className="text-base text-text-primary">{formatDate(value)}</Text>
      </PressableScale>
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View accessible className="flex-row justify-between gap-4 py-1.5">
      <Text className="text-sm text-text-secondary">{label}</Text>
      <Text className="flex-1 text-right text-sm font-semibold text-text-primary">{value}</Text>
    </View>
  );
}
