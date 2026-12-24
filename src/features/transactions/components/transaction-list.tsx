import { memo, useMemo, type ReactElement } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { EmptyState, LoadingState, PressableScale, TransactionRow } from "@/components/ui";
import { TOP_FADE_HEIGHT, TopFade } from "@/components/ui/top-fade";
import { useTheme } from "@/theme/theme-provider";
import { useTransactions } from "../hooks/use-transactions";
import { buildListItems, type TransactionListItem } from "../utils/build-list-items";
import { DateHeader } from "./date-header";
import { TransactionsEmptyState } from "./transactions-empty-state";

type Row = Extract<TransactionListItem, { kind: "transaction" }>;

// Every prop is a string, so a reload only re-renders the rows that changed.
const ListRow = memo(function ListRow({
  id,
  type,
  title,
  subtitle,
  amount,
  icon,
  color,
  date,
}: Omit<Row, "kind" | "key"> & { id: string }) {
  const { colors } = useTheme();

  return (
    <PressableScale
      // `navigate`, so a quick second tap doesn't open the screen twice.
      onPress={() => router.navigate({ pathname: "/transaction-details", params: { id } })}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityHint="Opens the details"
      className="px-5"
    >
      <TransactionRow
        title={title}
        subtitle={[subtitle, date].filter(Boolean).join(" · ")}
        amount={amount}
        icon={icon}
        color={color ?? (type === "transfer" ? colors.info : colors.textSecondary)}
        highlight={type === "income"}
      />
    </PressableScale>
  );
});

const renderItem: ListRenderItem<TransactionListItem> = ({ item }) => {
  if (item.kind === "header") return <DateHeader title={item.title} />;

  const { kind, key, ...row } = item;

  return <ListRow id={key} {...row} />;
};

const keyExtractor = (item: TransactionListItem) => item.key;
const getItemType = (item: TransactionListItem) => item.kind;

type TransactionListProps = {
  /** Keeps only the newest few. All are listed without it. */
  limit?: number;
  /** Groups by day under date headers that stick to the top. */
  grouped?: boolean;
  /** Lists only one wallet's transactions. */
  walletId?: string;
  /** Changing it reloads the list, such as a wallet's `updatedAt`. */
  version?: number;
  /** Scrolls with the list, above the first row. */
  header?: ReactElement;
  /** Space below the last row, such as for the tab bar. */
  bottomInset?: number;
  /** Softens the top edge, for a list that starts partway down the screen. */
  fade?: boolean;
};

/** The transaction list of Home, History and wallets. It loads its own data. */
export function TransactionList({
  limit,
  grouped = false,
  header,
  bottomInset = 0,
  walletId,
  version,
  fade = false,
}: TransactionListProps) {
  const { transactions, isLoading, error } = useTransactions({ limit, walletId, version });
  const { items, headerIndices } = useMemo(
    () => buildListItems(transactions, { grouped, walletId }),
    [transactions, grouped, walletId],
  );

  // What stands in for the rows while there are none.
  let status: ReactElement | null = null;

  if (isLoading) {
    // One wallet's rows load at once, so a spinner would only flash.
    status = walletId ? <View /> : <LoadingState />;
  } else if (items.length === 0) {
    status = error ? (
      <EmptyState title="Couldn't load transactions" description={error} />
    ) : (
      <TransactionsEmptyState />
    );
  }

  if (status && !header) {
    return <View style={{ paddingBottom: bottomInset }}>{status}</View>;
  }

  const list = (
    <FlashList
      data={items}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemType={getItemType}
      stickyHeaderIndices={headerIndices}
      ListHeaderComponent={header}
      ListEmptyComponent={status}
      // On by default, it would keep a newly added transaction out of view.
      maintainVisibleContentPosition={{ disabled: true }}
      contentContainerStyle={{
        paddingTop: fade ? TOP_FADE_HEIGHT : 0,
        paddingBottom: bottomInset,
      }}
      showsVerticalScrollIndicator={false}
    />
  );

  if (!fade) return list;

  return (
    <View className="flex-1">
      {list}
      <TopFade />
    </View>
  );
}
