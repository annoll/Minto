import { memo, useMemo, type ReactElement } from "react";
import { View } from "react-native";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { EmptyState, LoadingState, TransactionRow } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { useTransactions } from "../hooks/use-transactions";
import { buildListItems, type TransactionListItem } from "../utils/build-list-items";
import { DateHeader } from "./date-header";
import { TransactionsEmptyState } from "./transactions-empty-state";

type Row = Extract<TransactionListItem, { kind: "transaction" }>;

// Every prop is a string, so a reload only re-renders the rows that changed.
const ListRow = memo(function ListRow({
  type,
  title,
  subtitle,
  amount,
  icon,
  color,
  date,
}: Omit<Row, "kind" | "key">) {
  const { colors } = useTheme();

  return (
    <View className="px-5">
      <TransactionRow
        title={title}
        subtitle={date ? `${subtitle} · ${date}` : subtitle}
        amount={amount}
        icon={icon}
        color={color ?? (type === "transfer" ? colors.info : colors.textSecondary)}
        highlight={type === "income"}
      />
    </View>
  );
});

const renderItem: ListRenderItem<TransactionListItem> = ({ item }) => {
  if (item.kind === "header") return <DateHeader title={item.title} />;

  const { kind, key, ...row } = item;

  return <ListRow {...row} />;
};

const keyExtractor = (item: TransactionListItem) => item.key;
const getItemType = (item: TransactionListItem) => item.kind;

type TransactionListProps = {
  /** Keeps only the newest few. All are listed without it. */
  limit?: number;
  /** Groups by day under date headers that stick to the top. */
  grouped?: boolean;
  /** Scrolls with the list, above the first row. Not shown when it is empty. */
  header?: ReactElement;
  /** Space below the last row, such as for the tab bar. */
  bottomInset?: number;
};

/** The transaction list used by Home and History. It loads its own data. */
export function TransactionList({
  limit,
  grouped = false,
  header,
  bottomInset = 0,
}: TransactionListProps) {
  const { transactions, isLoading, error } = useTransactions(limit);
  const { items, headerIndices } = useMemo(
    () => buildListItems(transactions, { grouped }),
    [transactions, grouped],
  );

  if (isLoading) return <LoadingState />;
  if (error && items.length === 0) {
    return <EmptyState title="Couldn't load transactions" description={error} />;
  }
  if (items.length === 0) return <TransactionsEmptyState />;

  return (
    <FlashList
      data={items}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemType={getItemType}
      stickyHeaderIndices={headerIndices}
      ListHeaderComponent={header}
      // On by default, it would keep a newly added transaction out of view.
      maintainVisibleContentPosition={{ disabled: true }}
      contentContainerStyle={{ paddingBottom: bottomInset }}
      showsVerticalScrollIndicator={false}
    />
  );
}
