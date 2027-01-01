import { View } from "react-native";
import { MoneyInput } from "@/components/ui/money-input";
import { Text } from "@/components/ui/text";
import type { FormRow } from "../utils/form";
import { DatePill } from "./parts";

type ScheduleEditorProps = {
  rows: FormRow[];
  /** The number of the first row. */
  firstNumber: number;
  /** On its own dates, the billing and due day are the same. */
  ownDates: boolean;
  onChange: (rows: FormRow[]) => void;
};

const FIELDS = [
  { key: "principal", label: "Principal" },
  { key: "interest", label: "Interest" },
  { key: "fee", label: "Fee" },
] as const;

/** Payments typed one by one, as the provider shows them. */
export function ScheduleEditor({ rows, firstNumber, ownDates, onChange }: ScheduleEditorProps) {
  const change = (index: number, changes: Partial<FormRow>) =>
    onChange(rows.map((row, at) => (at === index ? { ...row, ...changes } : row)));

  return (
    <View className="gap-3">
      {rows.map((row, index) => (
        <View key={index} className="gap-3 rounded-3xl bg-surface p-4">
          <Text className="text-sm font-bold text-text-primary">Payment {firstNumber + index}</Text>
          <DatePill
            label="Due date"
            value={row.dueDate ?? row.billingDate}
            minimum={ownDates ? undefined : row.billingDate}
            onChange={(day) =>
              change(index, ownDates ? { billingDate: day, dueDate: day } : { dueDate: day })
            }
          />
          {FIELDS.map((field) => (
            <MoneyInput
              key={field.key}
              tone="background"
              label={field.label}
              value={row[field.key]}
              placeholder="0.00"
              onChangeText={(value) => change(index, { [field.key]: value })}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
