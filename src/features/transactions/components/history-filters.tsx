import { useState } from "react";
import { ScrollView, View } from "react-native";
import { FilterChip } from "@/components/ui/filter-chip";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SearchField } from "@/components/ui/search-field";
import type { Wallet } from "@/features/wallets/types";
import { formatMonthKey } from "@/lib/utils/month";
import type { TransactionFilters } from "../utils/filter-transactions";

const TYPES = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
  { value: "goal", label: "Goal" },
  { value: "adjustment", label: "Adjustment" },
] as const;

type HistoryFiltersProps = {
  filters: TransactionFilters;
  onChange: (next: Partial<TransactionFilters>) => void;
  wallets: Wallet[];
  /** Month keys to offer. */
  months: string[];
};

/** Search, type chips, and the month and wallet pills of the History screen. */
export function HistoryFilters({
  filters,
  onChange,
  wallets,
  months,
}: HistoryFiltersProps) {
  const [sheet, setSheet] = useState<"month" | "wallet" | null>(null);
  const wallet = wallets.find((item) => item.id === filters.walletId);
  const close = () => setSheet(null);

  return (
    <View className="gap-3 pt-3">
      <View className="px-5">
        <SearchField
          value={filters.query}
          onChange={(query) => onChange({ query })}
          placeholder="Search transactions"
        />
      </View>

      <ScrollView
        horizontal
        // A ScrollView grows by default, which would stretch the chips.
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {TYPES.map((type) => (
          <FilterChip
            key={type.value}
            label={type.label}
            selected={filters.type === type.value}
            onPress={() => onChange({ type: type.value })}
          />
        ))}
      </ScrollView>

      <View className="flex-row flex-wrap gap-2 px-5">
        <FilterChip
          size="sm"
          icon="calendar-outline"
          label={filters.month ? formatMonthKey(filters.month) : "All time"}
          selected={filters.month !== null}
          onPress={() => setSheet("month")}
        />
        <FilterChip
          size="sm"
          icon="wallet-outline"
          label={wallet?.name ?? "All wallets"}
          selected={filters.walletId !== null}
          onPress={() => setSheet("wallet")}
        />
      </View>

      <OptionSheet<string | null>
        visible={sheet === "month"}
        title="Date"
        options={[
          { value: null, label: "All time" },
          ...months.map((month) => ({ value: month, label: formatMonthKey(month) })),
        ]}
        value={filters.month}
        onChange={(month) => onChange({ month })}
        onClose={close}
      />
      <OptionSheet<string | null>
        visible={sheet === "wallet"}
        title="Wallet"
        options={[
          { value: null, label: "All wallets" },
          ...wallets.map((item) => ({
            value: item.id,
            label: item.isArchived ? `${item.name} (archived)` : item.name,
          })),
        ]}
        value={filters.walletId}
        onChange={(walletId) => onChange({ walletId })}
        onClose={close}
      />
    </View>
  );
}
