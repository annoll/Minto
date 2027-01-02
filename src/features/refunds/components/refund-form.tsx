import { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { MoneyInput } from "@/components/ui/money-input";
import { Select } from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { DatePill, LABEL_CLASS, Row, Screen } from "@/features/installments/components/parts";
import { syncReminders } from "@/features/installments/services/reminder-scheduler";
import { moneyText } from "@/features/installments/utils/form";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { createId } from "@/lib/utils/create-id";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate } from "@/lib/utils/format-date";
import { getPurchaseRefunds, getRefund, listRefundablePurchases } from "../services/refund-queries";
import { createRefund, deleteRefund, previewRefund, updateRefund } from "../services/refund-service";
import { refundErrorMessage } from "../utils/error-message";
import { purchaseName } from "./refunds-view";

/** A day picked is taken as noon, and today as now. */
const toMoment = (day: number) =>
  new Date(day).toDateString() === new Date().toDateString()
    ? Date.now()
    : new Date(day).setHours(12, 0, 0, 0);

const monthOf = (time: number) =>
  new Date(time).toLocaleDateString("en-US", { month: "long", year: "numeric" });

type RefundFormProps = {
  /** The purchase to start from, when adding. */
  purchaseId?: string;
  /** The refund to change, when editing. */
  refundId?: string;
  onClose: () => void;
};

/** Reads what the form starts from, once. */
function load(refundId?: string) {
  const refund = refundId ? getRefund(refundId) : null;
  // The one being edited may have used up all that was left.
  const purchases = listRefundablePurchases();

  if (!refund) return { refund, purchases };

  const original = getPurchaseRefunds(refund.purchaseTransactionId).rows[0];
  const found = purchases.find((row) => row.entry.id === refund.purchaseTransactionId);
  const purchase = {
    entry: original.purchase,
    categoryName: original.categoryName,
    walletName: original.walletName,
    remaining: (found?.remaining ?? 0) + refund.amount,
  };

  return { refund, purchases: [purchase] };
}

export function RefundForm({ purchaseId, refundId, onClose }: RefundFormProps) {
  const [initial] = useState(() => {
    try {
      return load(refundId);
    } catch {
      return null;
    }
  });
  const { wallets, isLoading } = useWallets();

  if (!initial || (refundId && !initial.refund)) {
    return (
      <Screen title="Refund" onBack={onClose}>
        <EmptyState title="Refund not found" description="It may have been deleted." />
      </Screen>
    );
  }
  if (isLoading) {
    return (
      <Screen title="Refund" onBack={onClose}>
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Fields
      key={refundId ?? "new"}
      initial={initial}
      purchaseId={purchaseId}
      wallets={wallets}
      onClose={onClose}
    />
  );
}

function Fields({
  initial: { refund, purchases },
  purchaseId,
  wallets,
  onClose,
}: {
  initial: ReturnType<typeof load>;
  purchaseId?: string;
  wallets: ReturnType<typeof useWallets>["wallets"];
  onClose: () => void;
}) {
  const toast = useToast();
  // One id for this form, so a second tap can't record it again.
  const [id] = useState(() => refund?.id ?? createId("refund"));
  const [selected, setSelected] = useState(
    refund?.purchaseTransactionId ??
      (purchases.some((row) => row.entry.id === purchaseId) ? purchaseId! : null),
  );
  const [input, setInput] = useState(() => (refund ? moneyText(refund.amount) : ""));
  const [destinationId, setDestinationId] = useState(refund?.destinationWalletId ?? null);
  const [date, setDate] = useState(() => refund?.date ?? Date.now());
  const [note, setNote] = useState(refund?.note ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const purchase = purchases.find((row) => row.entry.id === selected);
  const source = wallets.find((wallet) => wallet.id === purchase?.entry.walletId);
  // A card can only be given back what was bought with it.
  const destinations = wallets.filter(
    (wallet) =>
      !wallet.isArchived &&
      (wallet.type !== "credit" || wallet.id === source?.id) &&
      (!source || wallet.currency === source.currency),
  );
  const destination = destinations.find((wallet) => wallet.id === destinationId);
  const amount = parseMoneyToCentavos(input);

  // Only the note differs, which moves no money and is allowed even when the
  // rest is locked, as after a settlement.
  const noteOnly =
    !!refund &&
    amount === refund.amount &&
    destinationId === refund.destinationWalletId &&
    new Date(date).toDateString() === new Date(refund.date).toDateString();

  const preview = useMemo(() => {
    if (noteOnly || !purchase || !destination || !amount) return {};

    try {
      return {
        effect: previewRefund(
          {
            id,
            purchaseId: purchase.entry.id,
            amount,
            destinationWalletId: destination.id,
            date: toMoment(date),
          },
          { replacing: !!refund },
        ),
      };
    } catch (reason) {
      return { error: refundErrorMessage(reason) };
    }
  }, [noteOnly, purchase, destination, amount, date, id, refund]);

  const { effect, error } = preview;
  const name = purchase ? purchaseName(purchase.entry.note, purchase.categoryName) : "";

  const lines: [string, string][] = effect
    ? [
        ["Purchase", `${name} · ${formatCurrency(purchase!.entry.amount)}`],
        ["Refund", formatCurrency(amount!)],
        ["To", destination!.name],
        ["Date", formatDate(date)],
        ["Left to refund after", formatCurrency(effect.remaining)],
        [
          "Spending and budget",
          `${purchase!.categoryName ?? "Spending"} goes down by ${formatCurrency(amount!)} in ${monthOf(date)}`,
        ],
        ...(effect.toDebt
          ? ([["Comes off what you owe", `${formatCurrency(effect.toDebt)} on ${source?.name}`]] as [string, string][])
          : []),
        ...(effect.planLeft !== null
          ? ([["Installment principal left", formatCurrency(effect.planLeft)]] as [string, string][])
          : []),
        ...(effect.toWallet
          ? ([[`Goes into ${destination!.name}`, formatCurrency(effect.toWallet)]] as [string, string][])
          : []),
      ]
    : [];

  async function save(action: () => Promise<unknown>, done: string) {
    setIsSaving(true);
    try {
      await action();
    } catch (reason) {
      setIsSaving(false);
      Alert.alert("Not saved", refundErrorMessage(reason));
      return;
    }
    syncReminders();
    toast.success({ title: done });
    onClose();
  }

  function submit() {
    if (isSaving) return;
    if (noteOnly) {
      save(
        () =>
          updateRefund({
            id,
            purchaseId: refund.purchaseTransactionId,
            amount: refund.amount,
            destinationWalletId: refund.destinationWalletId,
            date: refund.date,
            note,
          }),
        "Refund updated",
      );
      return;
    }
    if (!effect) return;
    const values = {
      id,
      purchaseId: purchase!.entry.id,
      amount: amount!,
      destinationWalletId: destination!.id,
      date: toMoment(date),
      note,
    };

    Alert.alert(
      refund ? "Save changes?" : "Record this refund?",
      lines.map(([label, value]) => `${label}: ${value}`).join("\n"),
      [
        { text: "Back", style: "cancel" },
        {
          text: "Save",
          onPress: () =>
            save(
              () => (refund ? updateRefund(values) : createRefund(values)),
              refund ? "Refund updated" : "Refund recorded",
            ),
        },
      ],
      { cancelable: true },
    );
  }

  function remove() {
    Alert.alert(
      "Delete this refund?",
      "Balances, spending and any installment go back to how they were without it.",
      [
        { text: "Back", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => save(() => deleteRefund(id), "Refund deleted") },
      ],
      { cancelable: true },
    );
  }

  return (
    <Screen title={refund ? "Edit refund" : "Add refund"} onBack={onClose}>
      {!refund && purchases.length === 0 ? (
        <EmptyState title="Nothing to refund" description="Record an expense first." />
      ) : (
        <>
          <Select
            label="Original purchase"
            value={selected}
            options={purchases.map((row) => ({
              value: row.entry.id,
              label: `${purchaseName(row.entry.note, row.categoryName)} · ${formatCurrency(row.entry.amount)} · ${formatDate(row.entry.date)}`,
            }))}
            onChange={(value) => {
              setSelected(value);
              setDestinationId(null);
            }}
            placeholder="Choose a purchase"
            disabled={!!refund}
          />
          {purchase ? (
            <Text className="text-xs text-text-tertiary">
              Paid with {purchase.walletName} · {formatCurrency(purchase.remaining)} can be refunded
            </Text>
          ) : null}
          <MoneyInput
            label="Refund amount"
            value={input}
            onChangeText={setInput}
            placeholder="0.00"
            error={error}
          />
          <Select
            label="Destination wallet"
            value={destination?.id ?? null}
            options={destinations.map((wallet) => ({
              value: wallet.id,
              label: `${wallet.name} · ${formatCurrency(wallet.balance)}`,
            }))}
            onChange={setDestinationId}
            placeholder="Choose a wallet"
            helperText="Anything still owed on the purchase is cleared first for installments and PayLater."
          />
          <DatePill
            label="Refund date"
            value={date}
            onChange={setDate}
            minimum={purchase?.entry.date}
            maximum={Date.now()}
          />
          <Input label="Note or reference (optional)" value={note} onChangeText={setNote} maxLength={120} />

          {lines.length ? (
            <View className="rounded-3xl bg-surface px-4 py-3">
              <Text className={LABEL_CLASS}>Summary</Text>
              {lines.map(([label, value]) => (
                <Row key={label} label={label} value={value} />
              ))}
            </View>
          ) : null}

          <Button
            title={noteOnly ? "Save note" : refund ? "Review changes" : "Review refund"}
            size="lg"
            disabled={noteOnly ? note.trim() === (refund.note ?? "") : !effect}
            loading={isSaving}
            onPress={submit}
          />
          {refund ? (
            <Button title="Delete refund" variant="ghost" disabled={isSaving} onPress={remove} />
          ) : null}
        </>
      )}
    </Screen>
  );
}
