import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// The same icons as the add button's sheet.
import BanknoteArrowDown from "lucide-react-native/icons/banknote-arrow-down";
import BanknoteArrowUp from "lucide-react-native/icons/banknote-arrow-up";
import ChevronsRightLeftOffset from "lucide-react-native/icons/chevrons-right-left-offset";
import {
  Button,
  EmptyState,
  IconButton,
  LoadingState,
  SegmentedControl,
  Text,
} from "@/components/ui";
import { useIsTyping } from "@/hooks/use-is-typing";
import { formatCurrency } from "@/lib/utils";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { useAddTransaction, type AddType } from "../hooks/use-add-transaction";
import { useCategories, useSubcategories } from "../hooks/use-categories";
import { AmountDisplay } from "./amount-display";
import { CategoryPicker } from "./category-picker";
import { DateField } from "./date-field";
import { EntryFormLayout } from "./entry-form-layout";
import { EntryMessage } from "./entry-message";
import { NoteField } from "./note-field";
import { SubcategoryPicker } from "./subcategory-picker";
import { TransferFields } from "./transfer-fields";
import { WalletSelector } from "./wallet-selector";

const TYPE_OPTIONS = [
  { value: "expense", label: "Expense", icon: (color: string) => <BanknoteArrowUp size={20} color={color} /> },
  { value: "income", label: "Income", icon: (color: string) => <BanknoteArrowDown size={20} color={color} /> },
  { value: "transfer", label: "Transfer", icon: (color: string) => <ChevronsRightLeftOffset size={20} color={color} /> },
] as const;

type AddTransactionFormProps = {
  initialType: AddType;
  /** Starts selected, when opened from that wallet. */
  initialWalletId?: string;
  onClose: () => void;
  onAddWallet: () => void;
};

export function AddTransactionForm({
  initialType,
  initialWalletId,
  onClose,
  onAddWallet,
}: AddTransactionFormProps) {
  const insets = useSafeAreaInsets();
  // The note uses the system keyboard, so the keypad gets out of the way.
  const [isTypingNote, setIsTypingNote] = useIsTyping();
  const { wallets, isLoading, error: walletsError } = useWallets();
  const form = useAddTransaction(initialType, wallets, onClose, initialWalletId);
  const isTransfer = form.type === "transfer";
  // Transfers have no category; the expense ones stay loaded behind that tab.
  // Both are loaded up front, so switching tabs never leaves the row empty.
  const expenseCategories = useCategories("expense");
  const incomeCategories = useCategories("income");
  const { categories, error: categoriesError } =
    form.type === "income" ? incomeCategories : expenseCategories;
  const subcategories = useSubcategories(
    form.type === "transfer" ? "expense" : form.type,
  );
  const needsWallet = isTransfer
    ? form.transfer.sources.length === 0
    : form.walletOptions.length === 0;

  const header = (
    <View className="flex-row items-center justify-between px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <View style={{ width: 168 }}>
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

  if (isLoading || walletsError || needsWallet) {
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
            title={isTransfer ? "Add another wallet" : "Add a wallet first"}
            description={
              isTransfer
                ? "A transfer needs two wallets, and it can't start from a credit card."
                : form.type === "income"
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
      keypadHidden={isTypingNote}
      actions={
        isTransfer ? (
          <Button
            title={
              !form.isPayment
                ? "Transfer"
                : form.centavos > 0
                  ? `Pay ${formatCurrency(form.centavos)}`
                  : "Pay card"
            }
            size="lg"
            disabled={!form.canSubmit}
            loading={form.isSaving}
            onPress={form.submit}
          />
        ) : (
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
                disabled={!form.canSubmit}
                loading={form.isSaving}
                onPress={form.submit}
              />
            </View>
          </View>
        )
      }
    >
      <View className="flex-1 items-center justify-center gap-3">
        <AmountDisplay value={form.amount} showCursor={!isTypingNote} />
        <EntryMessage error={form.error} warning={form.warning} />
        <DateField value={form.date} onChange={form.changeDate} />
      </View>

      <NoteField
        value={form.note}
        onChange={form.changeNote}
        editable={!form.isSaving}
        onFocusChange={setIsTypingNote}
      />

      {/* As tall on every tab, so what is above doesn't move. */}
      <View className="min-h-[52px] justify-center">
        {isTransfer ? (
          <TransferFields
            choices={form.transfer}
            isPayment={form.isPayment}
            onChangeSource={form.changeSource}
            onChangeDestination={form.changeDestination}
            onSwap={form.swapWallets}
          />
        ) : categoriesError ? (
          <Text className="px-5 text-sm text-expense">{categoriesError}</Text>
        ) : (
          // Together, so the closed subcategory row adds no gap.
          <View>
            <CategoryPicker
              key={form.type}
              categories={categories}
              value={form.categoryId}
              onChange={form.changeCategory}
            />
            <SubcategoryPicker
              subcategories={subcategories}
              category={categories.find((item) => item.id === form.categoryId)}
              value={form.subcategoryId}
              onChange={form.changeSubcategory}
            />
          </View>
        )}
      </View>
    </EntryFormLayout>
  );
}
