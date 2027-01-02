import { Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Dropdown } from "@/components/ui/dropdown";
import { FilterChip } from "@/components/ui/filter-chip";
import { SearchField } from "@/components/ui/search-field";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { formatMonthKey } from "@/lib/utils/month";
import { useTheme } from "@/theme/theme-provider";
import type { TransactionFilters } from "../utils/filter-transactions";
import { MonthGrid } from "./month-grid";

export const TYPE_FILTERS = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
  { value: "adjustment", label: "Adjustment" },
] as const;

type HistoryFiltersProps = {
  filters: TransactionFilters;
  onChange: (next: Partial<TransactionFilters>) => void;
  wallets: Wallet[];
  /** Month keys to offer. */
  months: string[];
};

/** Search with the wallet filter beside it, type chips, then the month. */
export function HistoryFilters({
  filters,
  onChange,
  wallets,
  months,
}: HistoryFiltersProps) {
  const { colors } = useTheme();
  const wallet = wallets.find((item) => item.id === filters.walletId);
  const walletOptions = [
    { id: null, name: "All wallets" },
    ...wallets.map((item) => ({
      id: item.id,
      name: item.isArchived ? `${item.name} (archived)` : item.name,
    })),
  ];

  return (
    <View className="gap-3 pt-3">
      <View className="flex-row items-center gap-2 px-5">
        <View className="flex-1">
          <SearchField
            value={filters.query}
            onChange={(query) => onChange({ query })}
            placeholder="Search transactions"
          />
        </View>

        <Dropdown
          width={220}
          align="right"
          trigger={(open, isOpen) => (
            <Pressable
              onPress={open}
              accessibilityRole="button"
              accessibilityLabel={wallet ? `Filter by wallet, ${wallet.name}` : "Filter by wallet"}
              accessibilityState={{ expanded: isOpen }}
              className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface active:opacity-70"
            >
              <Ionicons name="options-outline" size={20} color={colors.textSecondary} />
              {wallet ? (
                <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-primary" />
              ) : null}
            </Pressable>
          )}
        >
          {(close) => (
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
              <Text className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Wallet
              </Text>
              {walletOptions.map((option) => {
                const selected = option.id === filters.walletId;

                return (
                  <Pressable
                    key={option.id ?? "all"}
                    onPress={() => {
                      onChange({ walletId: option.id });
                      close();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className="h-12 flex-row items-center gap-3 rounded-2xl px-3 active:bg-surface-secondary"
                  >
                    <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-text-primary">
                      {option.name}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={18} color={colors.primaryText} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </Dropdown>
      </View>

      <ScrollView
        horizontal
        // A ScrollView grows by default, which would stretch the chips.
        style={{ flexGrow: 0 }}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {TYPE_FILTERS.map((type) => (
          <FilterChip
            key={type.value}
            label={type.label}
            selected={filters.type === type.value}
            onPress={() => onChange({ type: type.value })}
          />
        ))}
      </ScrollView>

      <View className="flex-row items-center justify-between gap-3 px-5">
        <Dropdown
          width={248}
          trigger={(open, isOpen) => (
            <Pressable
              onPress={open}
              accessibilityRole="button"
              accessibilityLabel="Month"
              accessibilityValue={{ text: filters.month ? formatMonthKey(filters.month) : "All time" }}
              accessibilityState={{ expanded: isOpen }}
              hitSlop={8}
              className="h-8 flex-row items-center gap-1 active:opacity-70"
            >
              <Text className="text-sm font-bold text-text-primary">
                {filters.month ? formatMonthKey(filters.month) : "All time"}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        >
          {(close) => (
            <MonthGrid
              months={months}
              value={filters.month}
              onChange={(month) => {
                onChange({ month });
                close();
              }}
            />
          )}
        </Dropdown>

        {wallet ? (
          <FilterChip
            size="sm"
            icon="close"
            label={wallet.name}
            selected
            onPress={() => onChange({ walletId: null })}
          />
        ) : null}
      </View>
    </View>
  );
}
