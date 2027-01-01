import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { MoneyInput } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { useCategories } from "@/features/transactions/hooks/use-categories";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { createId } from "@/lib/utils/create-id";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate } from "@/lib/utils/format-date";
import { createExistingPlan, createNewPlan } from "../services/installment-service";
import { listLinkablePurchases } from "../services/plan-queries";
import { askReminderPermission, syncReminders } from "../services/reminder-scheduler";
import { useReminderStore } from "../reminder-store";
import { installmentErrorMessage } from "../utils/error-message";
import { addMonth, buildDraft, toRows, type FormValues, type InterestKind } from "../utils/form";
import { getItemTotal } from "../utils/plan-summary";
import { DatePill, LABEL_CLASS, Row, Screen } from "./parts";
import { ScheduleEditor } from "./schedule-editor";

type InstallmentFormProps = {
  /** Chosen already when opened from a card. */
  walletId?: string;
  onClose: () => void;
  onSaved: (id: string) => void;
};

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-2">
      <Text className={LABEL_CLASS}>{label}</Text>
      <SegmentedControl accessibilityLabel={label} value={value} options={options} onChange={onChange} />
    </View>
  );
}

/** Adds a new purchase paid in parts, or one already being paid. */
export function InstallmentForm({ walletId, onClose, onSaved }: InstallmentFormProps) {
  const toast = useToast();
  const { wallets, isLoading } = useWallets();
  const { categories } = useCategories("expense");
  // Made once, so saving twice can't record anything twice.
  const [ids] = useState(() => ({ plan: createId("ins"), purchase: createId("txn") }));
  const [cardId, setCardId] = useState<string | null>(walletId ?? null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const [downWalletId, setDownWalletId] = useState<string | null>(null);
  const [inCredit, setInCredit] = useState<"yes" | "no">("yes");
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [values, setValues] = useState<FormValues>(() => ({
    kind: "new",
    source: "record",
    linkedAmount: 0,
    price: "",
    downPayment: "",
    purchaseDate: Date.now(),
    months: "3",
    paidMonths: "0",
    remaining: "",
    billing: "statement",
    firstDate: null,
    interest: "none",
    interestValue: "",
    fee: "",
    feeTiming: "first",
    schedule: "equal",
    rows: null,
  }));

  const cards = wallets.filter((wallet) => wallet.type === "credit" && !wallet.isArchived);
  const card = cards.find((wallet) => wallet.id === cardId) ?? (cards.length === 1 ? cards[0] : undefined);
  const purchases = card ? listLinkablePurchases(card.id) : [];
  const purchase = purchases.find((entry) => entry.id === purchaseId);
  const existing = values.kind === "existing";
  const linked = !existing && values.source === "linked";
  const ownDates = values.billing === "own" || !card?.billingDay;

  /** Changing what the split is made from drops the hand-typed payments. */
  function change(changes: Partial<FormValues>) {
    setValues((current) => ({ ...current, rows: null, ...changes }));
    setError(undefined);
  }

  const input: FormValues = { ...values, linkedAmount: purchase?.amount ?? 0, purchaseDate: linked && purchase ? purchase.date : values.purchaseDate };
  let draft: ReturnType<typeof buildDraft> | undefined;
  let problem: string | undefined;
  // Custom rows start from the equal split.
  let equal: ReturnType<typeof buildDraft> | undefined;
  if (card) {
    try {
      equal = buildDraft({ ...input, schedule: "equal" }, card, new Date());
      draft = buildDraft(input, card, new Date());
    } catch (reason) {
      problem = installmentErrorMessage(reason);
    }
  }
  const rows = values.rows ?? (equal ? toRows(equal.items) : []);

  const missing = !card
    ? "Choose a card."
    : !name.trim()
      ? "Name this installment."
      : !existing && !linked && !categoryId
        ? "Choose a category."
        : linked && !purchase
          ? "Choose a purchase."
          : draft && draft.downPayment > 0 && !downWalletId
            ? "Choose where the down payment came from."
            : undefined;

  async function save() {
    if (!draft || !card || missing || isSaving) return;
    setIsSaving(true);

    const common = {
      id: ids.plan,
      walletId: card.id,
      name,
      interest: draft.interest,
      scheduleType: values.schedule,
      billingMode: draft.billingMode,
      items: draft.items,
    };

    try {
      if (existing) {
        await createExistingPlan({
          ...common,
          totalMonths: draft.totalMonths,
          includedInUsedCredit: inCredit === "yes",
        });
      } else {
        await createNewPlan({
          ...common,
          purchase: linked
            ? { transactionId: purchase!.id }
            : {
                id: ids.purchase,
                amount: draft.principal,
                categoryId: categoryId!,
                note: name.trim(),
                date: values.purchaseDate,
              },
          upfrontFee: draft.upfrontFee,
          downPayment: draft.downPayment
            ? { walletId: downWalletId!, amount: draft.downPayment }
            : undefined,
        });
      }
      toast.success({ title: "Installment added", description: name.trim() });
      if (useReminderStore.getState().enabled) {
        askReminderPermission().then(() => syncReminders());
      }
      onSaved(ids.plan);
    } catch (reason) {
      setError(installmentErrorMessage(reason));
      setIsSaving(false);
    }
  }

  return (
    <Screen title="Add installment" onBack={onClose}>
      {isLoading ? (
        <LoadingState />
      ) : cards.length === 0 ? (
        <EmptyState
          title="No card yet"
          description="Add a Credit Card or PayLater wallet first."
        />
      ) : (
        <>
          <Choice
            label="Type"
            value={values.kind}
            options={[
              { value: "new", label: "New purchase" },
              { value: "existing", label: "Already paying" },
            ]}
            onChange={(kind) => change({ kind, firstDate: null })}
          />
          <Select
            label="Card or PayLater"
            value={card?.id ?? null}
            options={cards.map((wallet) => ({
              value: wallet.id,
              label: `${wallet.name} · ${wallet.creditSubtype === "bnpl" ? "PayLater" : "Credit Card"}`,
            }))}
            onChange={(id) => {
              setCardId(id);
              setPurchaseId(null);
              change({ firstDate: null });
            }}
            placeholder="Choose a card"
          />
          <Input
            label="Name"
            value={name}
            onChangeText={(text) => {
              setName(text);
              setError(undefined);
            }}
            placeholder="What is it?"
            maxLength={40}
          />

          {existing ? (
            <>
              <MoneyInput
                label="Principal left to pay"
                value={values.remaining}
                onChangeText={(remaining) => change({ remaining })}
                placeholder="0.00"
                helperText="Without interest that isn't billed yet"
              />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Input
                    label="Payments left"
                    value={values.months}
                    keyboardType="number-pad"
                    onChangeText={(months) => change({ months })}
                  />
                </View>
                <View className="flex-1">
                  <Input
                    label="Already paid"
                    value={values.paidMonths}
                    keyboardType="number-pad"
                    onChangeText={(paidMonths) => change({ paidMonths })}
                  />
                </View>
              </View>
              <Choice
                label="Is it in the card's used credit?"
                value={inCredit}
                options={[
                  { value: "yes", label: "Yes, included" },
                  { value: "no", label: "No, add it" },
                ]}
                onChange={setInCredit}
              />
            </>
          ) : (
            <>
              <Choice
                label="Purchase"
                value={values.source}
                options={[
                  { value: "record", label: "Record it now" },
                  { value: "linked", label: "Already recorded" },
                ]}
                onChange={(source) => change({ source, downPayment: "" })}
              />
              {linked ? (
                <Select
                  label="Recorded purchase"
                  value={purchaseId}
                  options={purchases.map((entry) => ({
                    value: entry.id,
                    label: `${formatCurrency(entry.amount)} · ${entry.note ?? formatDate(entry.date)}`,
                  }))}
                  onChange={(id) => {
                    setPurchaseId(id);
                    change({ firstDate: null });
                  }}
                  placeholder={purchases.length ? "Choose a purchase" : "No purchase on this card"}
                  disabled={purchases.length === 0}
                />
              ) : (
                <>
                  <MoneyInput
                    label="Full price"
                    value={values.price}
                    onChangeText={(price) => change({ price })}
                    placeholder="0.00"
                  />
                  <MoneyInput
                    label="Down payment (optional)"
                    value={values.downPayment}
                    onChangeText={(downPayment) => change({ downPayment })}
                    placeholder="0.00"
                    helperText={draft?.downPayment ? `Financed: ${formatCurrency(draft.principal)}` : undefined}
                  />
                  {draft?.downPayment ? (
                    <Select
                      label="Down payment from"
                      value={downWalletId}
                      options={wallets
                        .filter((wallet) => wallet.type !== "credit" && !wallet.isArchived)
                        .map((wallet) => ({
                          value: wallet.id,
                          label: `${wallet.name} · ${formatCurrency(wallet.balance)}`,
                        }))}
                      onChange={setDownWalletId}
                      placeholder="Choose a wallet"
                    />
                  ) : null}
                  <Select
                    label="Category"
                    value={categoryId}
                    options={categories.map((category) => ({ value: category.id, label: category.name }))}
                    onChange={(id) => {
                      setCategoryId(id);
                      setError(undefined);
                    }}
                    placeholder="Choose a category"
                  />
                  <DatePill
                    label="Purchase date"
                    value={values.purchaseDate}
                    maximum={Date.now()}
                    onChange={(purchaseDate) => change({ purchaseDate, firstDate: null })}
                  />
                </>
              )}
              <Input
                label="Number of monthly payments"
                value={values.months}
                keyboardType="number-pad"
                onChangeText={(months) => change({ months })}
              />
            </>
          )}

          {card?.billingDay ? (
            <Choice
              label="Billing"
              value={values.billing}
              options={[
                { value: "statement", label: "Card statement" },
                { value: "own", label: "My own dates" },
              ]}
              onChange={(billing) => change({ billing, firstDate: null })}
            />
          ) : null}
          <DatePill
            label={ownDates ? "First due date" : "First statement on or after"}
            value={
              values.firstDate ??
              (ownDates
                ? addMonth(existing ? Date.now() : input.purchaseDate)
                : (equal?.items[0]?.billingDate ?? input.purchaseDate))
            }
            onChange={(firstDate) => change({ firstDate })}
          />

          <Choice<InterestKind>
            label={existing ? "Interest on what's left" : "Interest"}
            value={values.interest}
            options={[
              { value: "none", label: "None" },
              { value: "fixed", label: "Fixed" },
              { value: "monthly", label: "% month" },
              { value: "annual", label: "% year" },
            ]}
            onChange={(interest) => change({ interest, interestValue: "" })}
          />
          {values.interest !== "none" ? (
            <MoneyInput
              label={values.interest === "fixed" ? "Total interest" : "Rate (%)"}
              currencySymbol={values.interest === "fixed" ? "₱" : "%"}
              value={values.interestValue}
              onChangeText={(interestValue) => change({ interestValue })}
              placeholder="0.00"
              helperText={values.interest === "fixed" ? undefined : "Flat rate on the starting amount"}
            />
          ) : null}
          {existing ? null : (
            <>
              <MoneyInput
                label="Processing fee (optional)"
                value={values.fee}
                onChangeText={(fee) => change({ fee })}
                placeholder="0.00"
              />
              {values.fee ? (
                <Choice
                  label="Fee is charged"
                  value={values.feeTiming}
                  options={[
                    { value: "now", label: "Right away" },
                    { value: "first", label: "On 1st payment" },
                  ]}
                  onChange={(feeTiming) => change({ feeTiming })}
                />
              ) : null}
            </>
          )}

          <Choice
            label="Schedule"
            value={values.schedule}
            options={[
              { value: "equal", label: "Equal" },
              { value: "custom", label: "Custom" },
            ]}
            onChange={(schedule) => change({ schedule })}
          />
          {values.schedule === "custom" && equal ? (
            <ScheduleEditor
              rows={rows}
              firstNumber={equal.items[0].number}
              ownDates={ownDates}
              onChange={(next) => {
                setValues((current) => ({ ...current, rows: next }));
                setError(undefined);
              }}
            />
          ) : null}

          {draft ? (
            <View className="rounded-3xl bg-surface px-4 py-2">
              {draft.items.slice(0, 12).map((item) => (
                <Row
                  key={item.number}
                  label={`${item.number}. ${formatDate(item.dueDate ?? item.billingDate)}`}
                  value={formatCurrency(getItemTotal(item))}
                />
              ))}
              {draft.items.length > 12 ? (
                <Text className="py-1 text-xs text-text-tertiary">
                  and {draft.items.length - 12} more
                </Text>
              ) : null}
              <Row
                label="Total to pay"
                value={formatCurrency(
                  draft.items.reduce((sum, item) => sum + getItemTotal(item), 0) + draft.upfrontFee,
                )}
              />
            </View>
          ) : null}

          <Text accessibilityLiveRegion="polite" className={`text-sm ${error ? "text-expense" : "text-text-tertiary"}`}>
            {error ?? problem ?? missing ?? ""}
          </Text>
          <Button
            title="Save installment"
            size="lg"
            disabled={!draft || !!missing}
            loading={isSaving}
            onPress={save}
          />
        </>
      )}
    </Screen>
  );
}
