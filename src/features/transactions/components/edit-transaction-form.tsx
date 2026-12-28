import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EmptyState, IconButton, LoadingState, Text } from "@/components/ui";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import type { Wallet } from "@/features/wallets/types";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import {
  getPaymentSources,
  getTransferDestinations,
} from "@/features/wallets/utils/transfer-destinations";
import { useIsTyping } from "@/hooks/use-is-typing";
import { formatCurrency } from "@/lib/utils";
import { useCategories, useSubcategories } from "../hooks/use-categories";
import { useEditTransaction } from "../hooks/use-edit-transaction";
import { useTransaction } from "../hooks/use-transaction";
import type { EntryType, TransactionDetails } from "../types";
import { getArchivedNotice, getEditNotice } from "../utils/transaction-details";
import { AmountDisplay } from "./amount-display";
import { CategoryPicker } from "./category-picker";
import { DateField } from "./date-field";
import { EntryFormLayout } from "./entry-form-layout";
import { EntryMessage } from "./entry-message";
import { NoteField } from "./note-field";
import { SubcategoryPicker } from "./subcategory-picker";
import { WalletSelector } from "./wallet-selector";

type EditTransactionFormProps = {
  id: string;
  onClose: () => void;
};

/** The edit screen for a transaction of any type. */
export function EditTransactionForm({ id, onClose }: EditTransactionFormProps) {
  const insets = useSafeAreaInsets();
  const { transaction, isLoading } = useTransaction(id);
  const { wallets, isLoading: walletsLoading, error } = useWallets();
  const blocker = transaction
    ? (getArchivedNotice(transaction) ?? getEditNotice(transaction))
    : null;

  if (!isLoading && !walletsLoading && !error && transaction && !blocker) {
    return (
      <EditFields
        key={transaction.id}
        entry={transaction}
        wallets={wallets}
        onClose={onClose}
      />
    );
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <Header title="Edit transaction" onClose={onClose} />
      {isLoading || walletsLoading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState title="Couldn't load wallets" description={error} />
      ) : blocker ? (
        <EmptyState title="Can't edit this" description={blocker} />
      ) : (
        <EmptyState
          title="Transaction not found"
          description="It may have been deleted."
        />
      )}
    </View>
  );
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <View className="flex-row items-center gap-3 px-5">
      <IconButton icon="close" label="Close" onPress={onClose} />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-lg font-bold text-text-primary"
        numberOfLines={1}
      >
        {title}
      </Text>
      {/* Keeps the title centered. */}
      <View className="w-11" />
    </View>
  );
}

function getTitle(entry: TransactionDetails) {
  if (entry.type === "transfer") {
    return entry.destinationType === "credit" ? "Edit card payment" : "Edit transfer";
  }

  return `Edit ${entry.type}`;
}

type EditFieldsProps = {
  entry: TransactionDetails;
  wallets: Wallet[];
  onClose: () => void;
};

function EditFields({ entry, wallets, onClose }: EditFieldsProps) {
  const form = useEditTransaction(entry, wallets, onClose);
  const { values } = form;
  // The note uses the system keyboard, so the keypad gets out of the way.
  const [isTypingNote, setIsTypingNote] = useIsTyping();
  const active = wallets.filter((wallet) => !wallet.isArchived);
  const find = (id: string | null) => active.find((wallet) => wallet.id === id);
  const wallet = find(values.walletId);
  const isEntry = entry.type === "expense" || entry.type === "income";

  const save = (
    <Button
      title="Save changes"
      size="lg"
      className="rounded-2xl"
      disabled={!form.canSubmit}
      loading={form.isSaving}
      onPress={form.submit}
    />
  );

  let actions: ReactNode = save;

  if (isEntry) {
    actions = (
      <View className="flex-row gap-3">
        <View className="flex-1">
          <WalletSelector
            wallets={active.filter(
              (item) => entry.type === "expense" || item.type !== "credit",
            )}
            selected={wallet}
            title={entry.type === "expense" ? "Pay from" : "Receive in"}
            onChange={(walletId) => form.change({ walletId })}
          />
        </View>
        <View className="flex-1">{save}</View>
      </View>
    );
  }

  return (
    <EntryFormLayout
      header={<Header title={getTitle(entry)} onClose={onClose} />}
      amount={values.amount}
      onChangeAmount={(amount) => form.change({ amount })}
      disabled={form.isSaving}
      keypadHidden={isTypingNote}
      actions={actions}
    >
      <View className="flex-1 items-center justify-center gap-3">
        {entry.type === "adjustment" ? (
          <Text className="text-sm text-text-secondary">
            Correct balance of {entry.walletName}
          </Text>
        ) : null}
        <AmountDisplay value={values.amount} showCursor={!isTypingNote} />
        <EntryMessage error={form.error} warning={form.warning} />

        {entry.type === "adjustment" ? (
          <AdjustmentSummary entry={entry} amount={values.amount} />
        ) : (
          <DateField value={new Date(values.date)} onChange={form.changeDay} />
        )}
      </View>

      <NoteField
        value={values.note}
        onChange={(note) => form.change({ note })}
        editable={!form.isSaving}
        onFocusChange={setIsTypingNote}
      />

      {entry.type === "transfer" ? (
        <TransferWallets entry={entry} form={form} wallets={active} />
      ) : null}

      {/* The same kind of room under the note as the category row gives. */}
      {entry.type === "adjustment" ? <View className="h-12" /> : null}

      {entry.type === "expense" || entry.type === "income" ? (
        <Categories
          type={entry.type}
          keepId={entry.categoryId}
          keepSubcategoryId={entry.subcategoryId ?? null}
          value={values.categoryId}
          subcategoryId={values.subcategoryId ?? null}
          // Another category starts without a subcategory.
          onChange={(categoryId) => {
            if (categoryId !== values.categoryId) {
              form.change({ categoryId, subcategoryId: null });
            }
          }}
          onChangeSubcategory={(subcategoryId) => form.change({ subcategoryId })}
        />
      ) : null}
    </EntryFormLayout>
  );
}

/** What the adjustment started from, and how far the new balance is from it. */
function AdjustmentSummary({
  entry,
  amount,
}: {
  entry: TransactionDetails;
  amount: string;
}) {
  const previous = (entry.balanceAfter ?? 0) - entry.amount;
  const balance = parseMoneyToCentavos(amount);
  const difference = balance === null || amount === "" ? null : balance - previous;

  return (
    <Text className="px-8 text-center text-sm text-text-secondary">
      Previous {formatCurrency(previous)}
      {difference === null
        ? ""
        : ` · Difference ${difference > 0 ? "+" : ""}${formatCurrency(difference)}`}
    </Text>
  );
}

function TransferWallets({
  entry,
  form,
  wallets,
}: {
  entry: TransactionDetails;
  form: ReturnType<typeof useEditTransaction>;
  wallets: Wallet[];
}) {
  const { walletId, destinationWalletId } = form.values;
  const isPayment = entry.destinationType === "credit";
  const notCredit = wallets.filter((wallet) => wallet.type !== "credit");
  // A wallet this payment emptied can still be chosen to pay it.
  const sources = isPayment
    ? getPaymentSources(
        notCredit.map((wallet) =>
          wallet.id === entry.walletId
            ? { ...wallet, balance: wallet.balance + entry.amount }
            : wallet,
        ),
      ).map((source) => wallets.find((wallet) => wallet.id === source.id)!)
    : notCredit;
  const destinations = isPayment
    ? wallets.filter((wallet) => wallet.type === "credit")
    : getTransferDestinations(wallets, walletId);

  return (
    <View className="flex-row gap-3 px-5">
      <View className="flex-1 gap-1">
        <Text className="text-xs text-text-secondary">From</Text>
        <WalletSelector
          wallets={sources}
          selected={wallets.find((wallet) => wallet.id === walletId)}
          title={isPayment ? "Pay from" : "Transfer from"}
          onChange={form.changeSource}
        />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-xs text-text-secondary">To</Text>
        <WalletSelector
          wallets={destinations}
          selected={wallets.find((wallet) => wallet.id === destinationWalletId)}
          title={isPayment ? "Card to pay" : "Transfer to"}
          onChange={(id) => form.change({ destinationWalletId: id })}
        />
      </View>
    </View>
  );
}

function Categories({
  type,
  keepId,
  keepSubcategoryId,
  value,
  subcategoryId,
  onChange,
  onChangeSubcategory,
}: {
  type: EntryType;
  keepId: string | null;
  keepSubcategoryId: string | null;
  subcategoryId: string | null;
  onChangeSubcategory: (id: string | null) => void;
  value: string | null;
  onChange: (id: string) => void;
}) {
  const { categories, error } = useCategories(type, keepId);
  const subcategories = useSubcategories(type, keepSubcategoryId);

  if (error) return <Text className="px-5 text-sm text-expense">{error}</Text>;
  // The picker scrolls to the choice when it appears, so wait for the pills.
  if (categories.length === 0) return <View className="h-12" />;

  return (
    // Together, so the closed subcategory row adds no gap.
    <View>
      <CategoryPicker categories={categories} value={value} onChange={onChange} />
      <SubcategoryPicker
        subcategories={subcategories}
        category={categories.find((item) => item.id === value)}
        value={subcategoryId}
        onChange={onChangeSubcategory}
      />
    </View>
  );
}
