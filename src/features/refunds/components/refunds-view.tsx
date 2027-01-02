import { useCallback, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { LABEL_CLASS, Screen } from "@/features/installments/components/parts";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate } from "@/lib/utils/format-date";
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
            <View className="rounded-3xl bg-surface px-4 py-1">
              {data.refunds.map((row, index) => (
                <RefundListRow
                  key={row.refund.id}
                  row={row}
                  divided={index > 0}
                  onPress={() => onOpen(row.refund.id)}
                />
              ))}
            </View>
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
      className={`gap-1 py-3 ${divided ? "border-t border-border" : ""}`}
    >
      <View className="flex-row justify-between gap-3">
        <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-text-primary">
          {name}
        </Text>
        <Text className="text-sm font-bold text-primary-text">+{formatCurrency(row.refund.amount)}</Text>
      </View>
      <Text className="text-xs text-text-tertiary">
        {formatDate(row.refund.date)} · to {row.destinationName}
      </Text>
      {row.status === "none" ? null : <RefundBadge status={row.status} />}
    </PressableScale>
  );
}
