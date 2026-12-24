import { useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  EmptyState,
  FilterChip,
  IconButton,
  Input,
  LoadingState,
  MoneyInput,
  NumericKeypad,
  SegmentedControl,
  Text,
} from "@/components/ui";
import { WALLET_TYPE_ICONS } from "@/features/wallets/data/wallet-types";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { formatCurrency } from "@/lib/utils";
import { duration } from "@/theme/tokens";
import { useAddTransaction } from "../hooks/use-add-transaction";
import { useCategories } from "../hooks/use-categories";
import type { EntryType } from "../types";
import { CategoryPicker } from "./category-picker";
import { DateField } from "./date-field";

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
  const [keypadOpen, setKeypadOpen] = useState(true);

  function openKeypad() {
    Keyboard.dismiss();
    setKeypadOpen(true);
  }

  /** Every other field closes the keypad to give the form its space back. */
  function closing<T>(change: (value: T) => void) {
    return (value: T) => {
      setKeypadOpen(false);
      change(value);
    };
  }

  const header = (
    <View className="flex-row items-center justify-between">
      <Text className="text-2xl font-bold text-text-primary">Add transaction</Text>
      <IconButton icon="close" label="Close" onPress={onClose} />
    </View>
  );

  if (isLoading || walletsError || form.walletOptions.length === 0) {
    return (
      <View className="flex-1 bg-background px-5" style={{ paddingTop: insets.top + 12 }}>
        {header}
        {isLoading ? (
          <LoadingState />
        ) : walletsError ? (
          <EmptyState title="Couldn't load wallets" description={walletsError} />
        ) : (
          <>
            <View className="mt-4">
              <SegmentedControl
                options={TYPE_OPTIONS}
                value={form.type}
                onChange={form.changeType}
                accessibilityLabel="Transaction type"
              />
            </View>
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
          </>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 12,
          paddingBottom: 24,
          gap: 20,
        }}
      >
        {header}

        <SegmentedControl
          options={TYPE_OPTIONS}
          value={form.type}
          onChange={form.changeType}
          accessibilityLabel="Transaction type"
        />

        <MoneyInput
          label="Amount"
          value={form.amount}
          onChangeText={form.changeAmount}
          placeholder="0.00"
          // The in-app keypad types here, so the phone keyboard stays closed.
          showSoftInputOnFocus={false}
          caretHidden
          contextMenuHidden
          onPressIn={openKeypad}
          onFocus={openKeypad}
          editable={!form.isSaving}
          error={form.error}
          helperText={form.warning}
        />

        <Field label="Category">
          {categoriesError ? (
            <Text className="text-sm text-expense">{categoriesError}</Text>
          ) : (
            <CategoryPicker
              categories={categories}
              value={form.categoryId}
              onChange={closing(form.changeCategory)}
            />
          )}
        </Field>

        <Field label={form.type === "expense" ? "Pay from" : "Receive in"}>
          <View className="flex-row flex-wrap gap-2">
            {form.walletOptions.map((wallet) => (
              <FilterChip
                key={wallet.id}
                icon={WALLET_TYPE_ICONS[wallet.type]}
                label={wallet.name}
                selected={wallet.id === form.wallet?.id}
                onPress={() => closing(form.changeWallet)(wallet.id)}
              />
            ))}
          </View>
          {form.wallet ? (
            <Text className="text-xs text-text-tertiary">
              {form.wallet.type === "credit"
                ? `Owed: ${formatCurrency(Math.max(0, -form.wallet.balance))}`
                : `Available: ${formatCurrency(form.wallet.balance)}`}
            </Text>
          ) : null}
        </Field>

        <Field label="Date">
          <DateField value={form.date} onChange={closing(form.changeDate)} />
        </Field>

        <Input
          label="Note (optional)"
          value={form.note}
          onChangeText={form.changeNote}
          onFocus={() => setKeypadOpen(false)}
          placeholder="What was it for?"
          maxLength={100}
          returnKeyType="done"
          editable={!form.isSaving}
        />
      </ScrollView>

      <View className="gap-3 px-5 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        {keypadOpen ? (
          <Animated.View entering={FadeIn.duration(duration.fast)}>
            <NumericKeypad
              value={form.amount}
              onChange={form.changeAmount}
              disabled={form.isSaving}
            />
          </Animated.View>
        ) : null}

        <Button
          title={form.type === "expense" ? "Save expense" : "Save income"}
          size="lg"
          pill
          disabled={!form.canSubmit}
          loading={form.isSaving}
          onPress={form.submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
        {label}
      </Text>
      {children}
    </View>
  );
}
