import { useCallback, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { LABEL_CLASS, Screen } from "@/features/installments/components/parts";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatShortDate } from "@/lib/utils/format-date";
import { formatMonthKey, toMonthKey } from "@/lib/utils/month";
import { listRefunds, type RefundRow } from "../services/refund-queries";
import { RefundBadge } from "./refund-badge";

export const purchaseName = (note: string | null | undefined, category: string | null | undefined) =>
  note?.trim() || category || "Purchase";

type RefundsViewProps = {
  onBack: () => void;
  onAdd: () => void;
  onOpen: (refundId: string) => void;
};

/** The total given back and every refund, newest first. */
export function RefundsView({ onBack, onAdd, onOpen }: RefundsViewProps) {
  const [data, setData] = useState<ReturnType<typeof listRefunds>>();
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      try {
        setData(listRefunds());
        setError(false);
      } catch {
        setError(true);
      }
    }, []),
  );

  return (
    <Screen title="Refunds" onBack={onBack}>
      {error ? (
        <EmptyState title="Couldn't load refunds" description="Please try again." />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          <View accessible className="rounded-3xl bg-surface p-5">
            <Text className={LABEL_CLASS}>Total refunded</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit className="text-3xl font-bold text-text-primary">
              {formatCurrency(data.total)}
            </Text>
            <Text className="text-sm text-text-tertiary">
              {data.refunds.length} {data.refunds.length === 1 ? "refund" : "refunds"}
            </Text>
          </View>

          <Button title="Add refund" size="lg" icon="add" onPress={onAdd} />

          {data.refunds.length === 0 ? (
            <EmptyState title="No refunds yet" description="Money given back for a purchase shows here." />
          ) : (
            groupByMonth(data.refunds).map((month) => (
              <View key={month.key} className="gap-2">
                <View className="flex-row justify-between px-1">
                  <Text className={LABEL_CLASS}>{formatMonthKey(month.key)}</Text>
                  <Text className="text-xs font-semibold text-text-secondary">
                    +{formatCurrency(month.total)}
                  </Text>
                </View>
                <View className="rounded-3xl bg-surface px-4 py-1">
                  {month.rows.map((row, index) => (
                    <RefundListRow
                      key={row.refund.id}
                      row={row}
                      divided={index > 0}
                      onPress={() => onOpen(row.refund.id)}
                    />
                  ))}
                </View>
              </View>
            ))
          )}
        </>
      )}
    </Screen>
  );
}

function RefundListRow({ row, divided, onPress }: { row: RefundRow; divided: boolean; onPress: () => void }) {
  const name = purchaseName(row.purchase.note, row.categoryName);

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${formatCurrency(row.refund.amount)} refund for ${name}`}
      className={`flex-row items-center gap-3 py-3 ${divided ? "border-t border-border" : ""}`}
    >
      <CategoryIcon icon={row.categoryIcon} color={row.categoryColor} />

      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-semibold text-text-primary">
          {name}
        </Text>
        <Text numberOfLines={1} className="text-xs text-text-secondary">
          {formatShortDate(row.refund.date)} · to {row.destinationName}
        </Text>
        {row.status === "none" ? null : <RefundBadge status={row.status} />}
      </View>

      <Text className="font-semibold text-primary-text">+{formatCurrency(row.refund.amount)}</Text>
    </PressableScale>
  );
}

/** Rows already newest first, split by the month they were refunded in. */
function groupByMonth(rows: RefundRow[]) {
  const months: { key: string; total: number; rows: RefundRow[] }[] = [];

  for (const row of rows) {
    const key = toMonthKey(row.refund.date);
    let month = months.at(-1);
    if (month?.key !== key) months.push((month = { key, total: 0, rows: [] }));
    month.total += row.refund.amount;
    month.rows.push(row);
  }

  return months;
}
