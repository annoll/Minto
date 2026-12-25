import { useMemo, useState } from "react";
import { View } from "react-native";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useTransactions } from "../hooks/use-transactions";
import {
  filterTransactions,
  getMonthOptions,
  hasFilters,
  NO_FILTERS,
  type TransactionFilters,
} from "../utils/filter-transactions";
import { HistoryFilters } from "./history-filters";
import { TransactionRows } from "./transaction-list";

/** Every transaction grouped by day, with search and filters. */
export function HistoryView({ bottomInset }: { bottomInset: number }) {
  const { transactions, isLoading, error } = useTransactions();
  const { wallets } = useWallets();
  const [filters, setFilters] = useState<TransactionFilters>(NO_FILTERS);
  // The list waits for a pause in typing. Clearing doesn't wait.
  const debounced = useDebouncedValue(filters.query, filters.query ? 200 : 0);
  const query = filters.query ? debounced : "";

  const { type, walletId, month } = filters;
  const applied = useMemo(
    () => ({ query, type, walletId, month }),
    [query, type, walletId, month],
  );
  const shown = useMemo(
    () => filterTransactions(transactions, applied),
    [transactions, applied],
  );
  const months = useMemo(() => getMonthOptions(transactions), [transactions]);

  return (
    <View className="flex-1">
      {/* Nothing to filter until there is a transaction. */}
      {transactions.length > 0 ? (
        <HistoryFilters
          filters={filters}
          onChange={(next) => setFilters((current) => ({ ...current, ...next }))}
          wallets={wallets}
          months={months}
        />
      ) : null}

      <TransactionRows
        transactions={shown}
        isLoading={isLoading}
        error={error}
        grouped
        walletId={walletId ?? undefined}
        bottomInset={bottomInset}
        resetKey={applied}
        onClearFilters={
          transactions.length > 0 && hasFilters(applied)
            ? () => setFilters(NO_FILTERS)
            : undefined
        }
      />
    </View>
  );
}
