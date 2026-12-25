import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  EmptyState,
  IconButton,
  LoadingState,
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
import { EntryFormLayout } from "./entry-form-layout";
import { EntryMessage } from "./entry-message";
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
    <EntryFormLayout
      header={header}
      amount={form.amount}
      onChangeAmount={form.changeAmount}
      disabled={form.isSaving}
      actions={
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
      }
    >
      <View className="flex-1 items-center justify-center gap-3">
        <AmountDisplay value={form.amount} />
        <EntryMessage error={form.error} warning={form.warning} />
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
    </EntryFormLayout>
  );
}
