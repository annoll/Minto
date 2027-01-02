import { memo, useEffect, useMemo, useRef, type ReactElement } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { FlashList, type FlashListRef, type ListRenderItem } from "@shopify/flash-list";
import { EmptyState, LoadingState, PressableScale, TransactionRow } from "@/components/ui";
import { TOP_FADE_HEIGHT, TopFade } from "@/components/ui/top-fade";
import { useTheme } from "@/theme/theme-provider";
import { useTransactions } from "../hooks/use-transactions";
import type { TransactionEntry } from "../types";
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
  tag,
}: Omit<Row, "kind" | "key"> & { id: string }) {
  const { colors } = useTheme();

  return (
    <PressableScale
      // `navigate`, so a quick second tap doesn't open the screen twice.
      onPress={() => router.navigate({ pathname: "/transactions/[id]", params: { id } })}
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
        tag={tag}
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
  /** A title for the rows, under `header`. Left out while there are none. */
  heading?: ReactElement;
  /** Space below the last row, such as for the tab bar. */
  bottomInset?: number;
  /** Softens the top edge, for a list that starts partway down the screen. */
  fade?: boolean;
};

/** The transaction list of Home and wallets. It loads its own data. */
export function TransactionList({
  limit,
  walletId,
  version,
  ...props
}: TransactionListProps) {
  const data = useTransactions({ limit, walletId, version });

  return <TransactionRows {...data} {...props} walletId={walletId} />;
}

type TransactionRowsProps = Omit<TransactionListProps, "limit" | "version"> & {
  transactions: TransactionEntry[];
  isLoading: boolean;
  error?: string;
  /** A new value scrolls back to the top, such as when the filters change. */
  resetKey?: unknown;
  /** Given while filters are on, and offered when nothing matches them. */
  onClearFilters?: () => void;
};

/** The rows of transactions that are already loaded. */
export function TransactionRows({
  transactions,
  isLoading,
  error,
  grouped = false,
  header,
  heading,
  bottomInset = 0,
  walletId,
  fade = false,
  resetKey,
  onClearFilters,
}: TransactionRowsProps) {
  const listRef = useRef<FlashListRef<TransactionListItem>>(null);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [resetKey]);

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
    ) : onClearFilters ? (
      <EmptyState
        compact
        icon="search"
        title="No matches"
        description="Try another word or filter."
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    ) : (
      <TransactionsEmptyState />
    );
  }

  if (status && !header) {
    return <View style={{ paddingBottom: bottomInset }}>{status}</View>;
  }

  const list = (
    <FlashList
      ref={listRef}
      data={items}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemType={getItemType}
      stickyHeaderIndices={headerIndices}
      ListHeaderComponent={
        heading ? (
          <>
            {header}
            {items.length ? heading : null}
          </>
        ) : (
          header
        )
      }
      ListEmptyComponent={status}
      // On by default, it would keep a newly added transaction out of view.
      maintainVisibleContentPosition={{ disabled: true }}
      contentContainerStyle={{
        paddingTop: fade ? TOP_FADE_HEIGHT : 0,
        paddingBottom: bottomInset,
      }}
      showsVerticalScrollIndicator={false}
      // A row can be tapped while the search keyboard is open.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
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
