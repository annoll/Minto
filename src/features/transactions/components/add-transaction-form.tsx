import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  EmptyState,
  IconButton,
  LoadingState,
  NumericKeypad,
  SegmentedControl,
  Text,
} from "@/components/ui";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { useAddTransaction } from "../hooks/use-add-transaction";
import { useCategories } from "../hooks/use-categories";
import type { EntryType } from "../types";
import { AmountDisplay } from "./amount-display";
import { CategoryPicker } from "./category-picker";
import { DateField } from "./date-field";
import { NoteField } from "./note-field";
import { WalletSelector } from "./wallet-selector";

const TYPE_OPTIONS = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
] as const;

type AddTransactionFormProps = {
  initialType: EntryType;
  onClose: () => void;
  onAddWallet: () => void;
};

export function AddTransactionForm({
  initialType,
  onClose,
  onAddWallet,
}: AddTransactionFormProps) {
  const insets = useSafeAreaInsets();
  const { wallets, isLoading, error: walletsError } = useWallets();
  const form = useAddTransaction(initialType, wallets, onClose);
  const { categories, error: categoriesError } = useCategories(form.type);
  // The tallest the screen has been, which is its height without the keyboard.
  const [fullHeight, setFullHeight] = useState(0);

  const header = (
    <View className="flex-row items-center justify-between px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <View className="w-48">
        <SegmentedControl
          size="sm"
          options={TYPE_OPTIONS}
          value={form.type}
          onChange={form.changeType}
          accessibilityLabel="Transaction type"
        />
      </View>
      {/* Balances the close button so the control stays centered. */}
      <View className="w-11" />
    </View>
  );

  if (isLoading || walletsError || form.walletOptions.length === 0) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
        {header}
        {isLoading ? (
          <LoadingState />
        ) : walletsError ? (
          <EmptyState title="Couldn't load wallets" description={walletsError} />
        ) : (
          <EmptyState
            icon="wallet-outline"
            title="Add a wallet first"
            description={
              form.type === "income"
                ? "Income needs a wallet that isn't a credit card."
                : "Every expense comes out of a wallet."
            }
            actionLabel="Add wallet"
            onAction={onAddWallet}
          />
        )}
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-background"
      onLayout={(event) => {
        const { height } = event.nativeEvent.layout;
        setFullHeight((current) => Math.max(current, height));
      }}
    >
      {/*
       * Keeps its full height if Android shrinks the window for the keyboard,
       * so the keyboard covers the keypad and nothing moves.
       */}
      <View
        style={[
          { paddingTop: insets.top + 12 },
          fullHeight ? { height: fullHeight } : { flex: 1 },
        ]}
      >
        {header}

        {/* Scrolls only when a small screen leaves too little room. */}
        <ScrollView
          className="flex-1"
          // Lets a category or the date be tapped while the keyboard is open.
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, gap: 12, paddingVertical: 12 }}
        >
          <View className="flex-1 items-center justify-center gap-3">
            <AmountDisplay value={form.amount} />

            {form.error || form.warning ? (
              <Text
                accessibilityLiveRegion="polite"
                className={[
                  "px-8 text-center text-sm",
                  form.error ? "text-expense" : "text-text-secondary",
                ].join(" ")}
              >
                {form.error ?? form.warning}
              </Text>
            ) : null}

            <DateField value={form.date} onChange={form.changeDate} />
          </View>

          <NoteField
            value={form.note}
            onChange={form.changeNote}
            editable={!form.isSaving}
          />

          {categoriesError ? (
            <Text className="px-5 text-sm text-expense">{categoriesError}</Text>
          ) : (
            <CategoryPicker
              key={form.type}
              categories={categories}
              value={form.categoryId}
              onChange={form.changeCategory}
            />
          )}
        </ScrollView>

        <View
          className="gap-3 rounded-t-3xl bg-surface-secondary px-5 pt-3"
          // Keeps a gap above the system navigation bar.
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <NumericKeypad
            value={form.amount}
            onChange={form.changeAmount}
            disabled={form.isSaving}
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <WalletSelector
                wallets={form.walletOptions}
                selected={form.wallet}
                title={form.type === "expense" ? "Pay from" : "Receive in"}
                onChange={form.changeWallet}
              />
            </View>
            <View className="flex-1">
              <Button
                title="Save"
                size="lg"
                className="rounded-2xl"
                disabled={!form.canSubmit}
                loading={form.isSaving}
                onPress={form.submit}
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
