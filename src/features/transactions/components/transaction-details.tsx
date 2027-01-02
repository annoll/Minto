import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CategoryIcon,
  Divider,
  EmptyState,
  IconButton,
  Text,
} from "@/components/ui";
import { PurchaseRefunds } from "@/features/refunds/components/purchase-refunds";
import { useTheme } from "@/theme/theme-provider";
import { useDeleteTransaction } from "../hooks/use-delete-transaction";
import { useTransaction } from "../hooks/use-transaction";
import {
  getArchivedNotice,
  getEditNotice,
  getTransactionDetails,
} from "../utils/transaction-details";

type TransactionDetailsViewProps = {
  id: string;
  onClose: () => void;
  onEdit: () => void;
  onRecordRefund: () => void;
  onOpenRefund: (refundId: string) => void;
};

/** One transaction of any type, with its edit and delete actions. */
export function TransactionDetailsView({
  id,
  onClose,
  onEdit,
  onRecordRefund,
  onOpenRefund,
}: TransactionDetailsViewProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { transaction, isLoading } = useTransaction(id);
  const confirmDelete = useDeleteTransaction(onClose);

  const details = transaction ? getTransactionDetails(transaction) : null;
  const archivedNotice = transaction ? getArchivedNotice(transaction) : null;
  const notice = archivedNotice ?? (transaction ? getEditNotice(transaction) : null);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-center gap-3 px-5">
        {/* Both sides are as wide, which keeps the title centered. */}
        <View className="w-24">
          <IconButton icon="arrow-back" label="Back" onPress={onClose} />
        </View>

        <Text
          accessibilityRole="header"
          className="flex-1 text-center text-lg font-bold text-text-primary"
          numberOfLines={1}
        >
          {details?.screenTitle ?? ""}
        </Text>

        <View className="w-24 flex-row justify-end gap-2">
          {transaction ? (
            <>
              <IconButton
                icon="pencil"
                label="Edit transaction"
                disabled={notice !== null}
                onPress={onEdit}
              />
              <IconButton
                icon="trash"
                label="Delete transaction"
                tone="danger"
                disabled={archivedNotice !== null || !!transaction.refundId}
                onPress={() => confirmDelete(transaction)}
              />
            </>
          ) : null}
        </View>
      </View>

      {isLoading ? null : !transaction || !details ? (
        <EmptyState
          title="Transaction not found"
          description="It may have been deleted."
        />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-8 px-5 pt-8">
            <View className="items-center gap-3">
              <CategoryIcon
                icon={details.icon}
                color={
                  details.color ??
                  (transaction.type === "transfer" ? colors.info : colors.textSecondary)
                }
                size="lg"
              />

              <View className="items-center gap-1 self-stretch">
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                  className={[
                    "text-4xl font-bold",
                    transaction.type === "income" ? "text-income" : "text-text-primary",
                  ].join(" ")}
                >
                  {details.amount}
                </Text>
                <Text className="text-sm text-text-secondary">{details.heading}</Text>
              </View>
            </View>

            <Card className="py-1">
              {details.rows.map((row, index) => (
                <View key={row.label}>
                  {index > 0 ? <Divider /> : null}
                  <View accessible className="flex-row justify-between gap-4 py-3.5">
                    <Text className="text-sm text-text-secondary">{row.label}</Text>
                    <Text className="flex-1 text-right font-semibold text-text-primary">
                      {row.value}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>

            {transaction.type === "expense" ? (
              <PurchaseRefunds
                purchaseId={transaction.id}
                amount={transaction.amount}
                onRecord={onRecordRefund}
                onOpen={onOpenRefund}
              />
            ) : null}
            {transaction.refundId ? (
              <Button
                title="Open refund"
                variant="secondary"
                size="lg"
                onPress={() => onOpenRefund(transaction.refundId!)}
              />
            ) : null}

            {notice ? (
              <Text className="text-center text-sm text-text-secondary">{notice}</Text>
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
