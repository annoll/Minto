import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { CategoryIcon } from "@/components/ui/category-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SearchField } from "@/components/ui/search-field";
import { Text } from "@/components/ui/text";
import { LABEL_CLASS } from "@/features/installments/components/parts";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate, formatShortDate } from "@/lib/utils/format-date";
import { matchesSearch } from "@/lib/utils/search";
import { useTheme } from "@/theme/theme-provider";
import type { RefundablePurchase } from "../services/refund-queries";
import { purchaseName } from "./refunds-view";

/** More rows than this are reached by searching. */
const SHOWN = 30;

type PurchasePickerProps = {
  purchases: RefundablePurchase[];
  selected?: RefundablePurchase;
  onChange: (purchase: RefundablePurchase) => void;
  disabled?: boolean;
};

/** Picks the purchase to refund from a searchable sheet. */
export function PurchasePicker({ purchases, selected, onChange, disabled = false }: PurchasePickerProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const matches = open
    ? purchases.filter((row) =>
        matchesSearch(query, {
          texts: [row.entry.note, row.categoryName, row.walletName, formatDate(row.entry.date)],
          amount: row.entry.amount,
        }),
      )
    : [];

  function close() {
    setOpen(false);
    setQuery("");
  }

  return (
    <View className="gap-2">
      <Text className={LABEL_CLASS}>Original purchase</Text>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Original purchase"
        accessibilityValue={{
          text: selected
            ? `${purchaseName(selected.entry.note, selected.categoryName)}, ${formatCurrency(selected.entry.amount)}`
            : "Choose a purchase",
        }}
        accessibilityState={{ expanded: open, disabled }}
        className={`min-h-16 flex-row items-center gap-3 rounded-xl border border-border bg-surface px-4 py-2 ${disabled ? "opacity-60" : ""}`}
      >
        {selected ? (
          <>
            <CategoryIcon size="sm" icon={selected.categoryIcon} color={selected.categoryColor} />
            <View className="flex-1">
              <Text numberOfLines={1} className="text-base font-semibold text-text-primary">
                {purchaseName(selected.entry.note, selected.categoryName)}
              </Text>
              <Text numberOfLines={1} className="text-xs text-text-secondary">
                {formatCurrency(selected.entry.amount)} · {formatDate(selected.entry.date)}
              </Text>
            </View>
          </>
        ) : (
          <Text className="flex-1 text-base text-text-tertiary">Choose a purchase</Text>
        )}
        {disabled ? null : <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />}
      </Pressable>

      <BottomSheet visible={open} onClose={close} scrollable>
        <View className="gap-2 pb-2">
          <Text className="text-lg font-bold text-text-primary">Choose a purchase</Text>
          <SearchField value={query} onChange={setQuery} placeholder="Search name, wallet or amount" />

          {matches.length === 0 ? (
            <Text className="py-6 text-center text-sm text-text-tertiary">No matching purchase.</Text>
          ) : null}

          <View>
            {matches.slice(0, SHOWN).map((row) => (
              <PressableScale
                key={row.entry.id}
                onPress={() => {
                  onChange(row);
                  close();
                }}
                scaleTo={0.98}
                accessibilityRole="button"
                accessibilityState={{ selected: row.entry.id === selected?.entry.id }}
                className="flex-row items-center gap-3 py-2.5"
              >
                <CategoryIcon icon={row.categoryIcon} color={row.categoryColor} />
                <View className="flex-1 gap-0.5">
                  <Text numberOfLines={1} className="font-semibold text-text-primary">
                    {purchaseName(row.entry.note, row.categoryName)}
                  </Text>
                  <Text numberOfLines={1} className="text-xs text-text-secondary">
                    {formatShortDate(row.entry.date)} · {row.walletName}
                  </Text>
                </View>
                <View className="items-end gap-0.5">
                  <Text className="font-semibold text-text-primary">
                    {formatCurrency(row.entry.amount)}
                  </Text>
                  {row.remaining < row.entry.amount ? (
                    <Text className="text-xs text-primary-text">{formatCurrency(row.remaining)} left</Text>
                  ) : null}
                </View>
              </PressableScale>
            ))}
          </View>

          {matches.length > SHOWN ? (
            <Text className="text-center text-xs text-text-tertiary">
              Search to find older purchases.
            </Text>
          ) : null}
        </View>
      </BottomSheet>
    </View>
  );
}
