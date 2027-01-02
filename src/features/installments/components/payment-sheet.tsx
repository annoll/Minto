import { useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Select } from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import type { Wallet } from "@/features/wallets/types";
import { createId } from "@/lib/utils/create-id";
import { formatCurrency } from "@/lib/utils/format-currency";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { moneyText } from "../utils/form";
import { DatePill } from "./parts";

export type PaymentForm = {
  title: string;
  note: string;
  amount: number;
  sourceId: string | null;
  date: number;
  /** A settlement may be zero, with nothing to pay from. */
  allowZero?: boolean;
  /** Shown under the fields for the amount typed. */
  preview?: (amount: number, date: number) => string;
  save: (values: { id: string; sourceWalletId: string; amount: number; date: number }) => Promise<string | undefined>;
};

/** A day picked is taken as noon, and today as now. */
const toMoment = (day: number) =>
  new Date(day).toDateString() === new Date().toDateString()
    ? Date.now()
    : new Date(day).setHours(12, 0, 0, 0);

function Fields({ form, wallets, onDone }: { form: PaymentForm; wallets: Wallet[]; onDone: () => void }) {
  const sources = wallets.filter((wallet) => wallet.type !== "credit" && !wallet.isArchived);
  // One id for this form, so a second tap can't record it again.
  const [id] = useState(() => createId("txn"));
  const [input, setInput] = useState(() => moneyText(form.amount));
  // A wallet archived since can't be picked again.
  const [sourceId, setSourceId] = useState(() =>
    sources.some((wallet) => wallet.id === form.sourceId)
      ? form.sourceId
      : sources.length === 1
        ? sources[0].id
        : null,
  );
  const [date, setDate] = useState(form.date);
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const amount = input ? parseMoneyToCentavos(input) : form.allowZero ? 0 : null;
  const valid = amount !== null && (amount > 0 ? !!sourceId : !!form.allowZero);

  let preview: string | undefined;
  if (amount !== null && form.preview) {
    try {
      preview = form.preview(amount, date);
    } catch (reason) {
      preview = reason instanceof Error ? reason.message : undefined;
    }
  }

  async function submit() {
    if (!valid || isSaving) return;
    setIsSaving(true);
    const message = await form.save({
      id,
      sourceWalletId: sourceId ?? "",
      amount: amount!,
      date: toMoment(date),
    });

    if (!message) return onDone();
    setIsSaving(false);
    setError(message);
  }

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-bold text-text-primary">{form.title}</Text>
        <Text className="text-sm text-text-secondary">{form.note}</Text>
      </View>
      <MoneyInput
        tone="background"
        label="Amount"
        value={input}
        onChangeText={(value) => {
          setInput(value);
          setError(undefined);
        }}
        placeholder="0.00"
        helperText={preview}
        error={error}
      />
      <Select
        tone="background"
        label="Pay from"
        value={sourceId}
        options={sources.map((wallet) => ({
          value: wallet.id,
          label: `${wallet.name} · ${formatCurrency(wallet.balance)}`,
        }))}
        onChange={(value) => {
          setSourceId(value);
          setError(undefined);
        }}
        placeholder="Choose a wallet"
      />
      <DatePill label="Date" value={date} onChange={setDate} maximum={Date.now()} />
      <Button title="Save" size="lg" disabled={!valid} loading={isSaving} onPress={submit} />
    </View>
  );
}

/** Amount, funding wallet and date, for paying, correcting or settling. */
export function PaymentSheet({
  form,
  wallets,
  onClose,
}: {
  form: PaymentForm | null;
  wallets: Wallet[];
  onClose: () => void;
}) {
  // The last form stays while the sheet slides away.
  // Each opening gets fresh fields, and so a new id.
  const [shown, setShown] = useState({ form, opening: 0 });
  if (form && form !== shown.form) setShown({ form, opening: shown.opening + 1 });

  return (
    <BottomSheet visible={!!form} onClose={onClose}>
      {shown.form ? (
        <Fields key={shown.opening} form={shown.form} wallets={wallets} onDone={onClose} />
      ) : null}
    </BottomSheet>
  );
}
