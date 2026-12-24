import { View } from "react-native";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { FilterChip } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { DateChoice } from "../utils/entry-date";

type DateFieldProps = {
  value: DateChoice;
  onChange: (value: DateChoice) => void;
};

/** Today and yesterday in one tap; older days come from Android's date dialog. */
export function DateField({ value, onChange }: DateFieldProps) {
  function openPicker() {
    DateTimePickerAndroid.open({
      mode: "date",
      value: value.kind === "picked" ? value.day : new Date(),
      maximumDate: new Date(),
      onValueChange: (_event, day) => onChange({ kind: "picked", day }),
    });
  }

  return (
    <View className="flex-row flex-wrap gap-2">
      <FilterChip
        label="Today"
        selected={value.kind === "today"}
        onPress={() => onChange({ kind: "today" })}
      />
      <FilterChip
        label="Yesterday"
        selected={value.kind === "yesterday"}
        onPress={() => onChange({ kind: "yesterday" })}
      />
      <FilterChip
        icon="calendar-outline"
        label={value.kind === "picked" ? formatDate(value.day) : "Pick date"}
        selected={value.kind === "picked"}
        onPress={openPicker}
      />
    </View>
  );
}
