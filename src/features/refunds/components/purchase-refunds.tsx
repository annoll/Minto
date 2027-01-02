import { useCallback, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button } from "@/components/ui/button";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import { LABEL_CLASS, Row } from "@/features/installments/components/parts";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate } from "@/lib/utils/format-date";
import { getPurchaseRefunds } from "../services/refund-queries";
import { getRefundStatus } from "../utils/refund-math";
import { RefundBadge } from "./refund-badge";

/** An expense's refunds, and the way to add one. */
export function PurchaseRefunds({
  purchaseId,
  amount,
  onRecord,
  onOpen,
}: {
  purchaseId: string;
  amount: number;
  onRecord: () => void;
  onOpen: (refundId: string) => void;
}) {
  const [data, setData] = useState<ReturnType<typeof getPurchaseRefunds>>();

  useFocusEffect(
    useCallback(() => {
      try {
        setData(getPurchaseRefunds(purchaseId));
      } catch {
        setData(undefined);
      }
    }, [purchaseId]),
  );

  if (!data) return null;

  const status = getRefundStatus(amount, data.refunded);

  return (
    <View className="gap-3">
      {status === "none" ? null : (
        <View className="rounded-3xl bg-surface px-4 py-3">
          <View className="flex-row items-center justify-between">
            <Text className={LABEL_CLASS}>Refunds</Text>
            <RefundBadge status={status} />
          </View>
          <Row label="Refunded" value={formatCurrency(data.refunded)} />
          <Row label="Net spending" value={formatCurrency(amount - data.refunded)} />
          {data.rows.map(({ refund }) => (
            <PressableScale
              key={refund.id}
              onPress={() => onOpen(refund.id)}
              accessibilityRole="button"
              accessibilityLabel={`Edit refund of ${formatCurrency(refund.amount)}`}
              className="min-h-12 flex-row items-center justify-between border-t border-border"
            >
              <Text className="text-sm text-text-secondary">{formatDate(refund.date)}</Text>
              <Text className="text-sm font-semibold text-primary-text">
                +{formatCurrency(refund.amount)}
              </Text>
            </PressableScale>
          ))}
        </View>
      )}
      {status === "full" ? null : (
        <Button title="Record refund" variant="secondary" size="lg" onPress={onRecord} />
      )}
    </View>
  );
}
