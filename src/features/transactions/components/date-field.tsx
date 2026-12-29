import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { PressableScale, Text } from "@/components/ui";
import { formatRelativeDate } from "@/lib/utils";
import { useTheme } from "@/theme/theme-provider";

type DateFieldProps = {
  /** The chosen day, or null for today. */
  value: Date | null;
  onChange: (day: Date) => void;
  /** What the date is for, read out by screen readers. */
  name?: string;
};

/** A pill showing the date; tapping it opens Android's date dialog. */
export function DateField({ value, onChange, name = "Date" }: DateFieldProps) {
  const { colors } = useTheme();
  const label = formatRelativeDate(value ?? new Date());

  function openPicker() {
    DateTimePickerAndroid.open({
      mode: "date",
      value: value ?? new Date(),
      maximumDate: new Date(),
      onValueChange: (_event, day) => onChange(day),
    });
  }

  return (
    <PressableScale
      onPress={openPicker}
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${label}`}
      hitSlop={4}
      className="h-10 flex-row items-center gap-2 self-center rounded-full border border-border bg-surface px-4"
    >
      <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
      <Text className="text-sm font-semibold text-text-primary">{label}</Text>
    </PressableScale>
  );
}
