import { useState } from "react";
import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { LoadingState } from "@/components/ui/loading-state";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { createCardPayment } from "@/features/wallets/services/transfer-service";
import { formatCurrency } from "@/lib/utils/format-currency";
import { formatDate, formatShortDate } from "@/lib/utils/format-date";
import { usePlan } from "../hooks/use-plan";
import {
  cancelPlan,
  correctPayment,
  editSettlement,
  removePlan,
  reversePayment,
  undoSettlement,
} from "../services/plan-actions";
import type { PlanDetails } from "../services/plan-queries";
import { settlePlan } from "../services/settlement-service";
import { calculateSettlement } from "../utils/amounts";
import { getItemTotal } from "../utils/plan-summary";
import { LABEL_CLASS, ProgressSegments, Row, Screen, StatusBadge } from "./parts";
import { PaymentSheet, type PaymentForm } from "./payment-sheet";

const STATE_LABELS = { active: "Active", completed: "Completed", settled: "Settled early", cancelled: "Cancelled" };

type Payment = PlanDetails["payments"][number];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text className={LABEL_CLASS}>{title}</Text>
      <View className="rounded-3xl bg-surface px-4 py-2">{children}</View>
    </View>
  );
}

function interestLabel(plan: PlanDetails) {
  if (plan.interestType === "none") return "None";
  if (plan.interestType === "fixed") return `${formatCurrency(plan.interestValue)} fixed`;

  return `${plan.interestValue / 100}% ${plan.rateBasis === "monthly" ? "a month" : "a year"}`;
}

type PlanDetailsViewProps = { planId: string; onBack: () => void; onEdit: () => void };

export function PlanDetailsView({ planId, onBack, onEdit }: PlanDetailsViewProps) {
  const toast = useToast();
  const { plan, billedUnpaid, loadError, isSaving, run } = usePlan(planId);
  const { wallets, reload } = useWallets();
  const [form, setForm] = useState<PaymentForm | null>(null);

  if (!plan) {
    return (
      <Screen title="Installment" onBack={onBack}>
        {loadError ? (
          <EmptyState title="Couldn't load this installment" description={loadError} />
        ) : plan === null ? (
          <EmptyState title="Installment not found" description="It may have been removed." />
        ) : (
          <LoadingState />
        )}
      </Screen>
    );
  }

  const { summary } = plan;
  const active = summary.state === "active";
  const closed = summary.state === "settled" || summary.state === "cancelled";
  const refunded = plan.items.reduce((sum, item) => sum + item.refundedPrincipal, 0);
  const total = summary.principal + summary.interest + summary.fees + plan.downPayment + plan.upfrontFee;

  /** Runs an action and says how it went. */
  async function act(action: () => Promise<unknown>, done: string) {
    const message = await run(action);
    reload();
    if (message) Alert.alert("Not saved", message);
    else toast.success({ title: done });

    return message;
  }

  const saving = async (action: () => Promise<unknown>, done: string) => {
    const message = await run(action);
    reload();
    if (!message) toast.success({ title: done });

    return message;
  };

  function confirm(title: string, message: string, label: string, onPress: () => void) {
    Alert.alert(
      title,
      message,
      [
        { text: "Back", style: "cancel" },
        { text: label, style: "destructive", onPress },
      ],
      { cancelable: true },
    );
  }

  function pay() {
    setForm({
      title: "Pay installment",
      note: `Goes to the oldest billed installment on ${plan!.wallet.name} first. Billed and unpaid: ${formatCurrency(billedUnpaid)}.`,
      amount: billedUnpaid,
      sourceId: null,
      date: Date.now(),
      save: (values) =>
        saving(
          () => createCardPayment({ ...values, destinationWalletId: plan!.walletId }),
          "Payment saved",
        ),
    });
  }

  function correct(payment: Payment) {
    setForm({
      title: "Correct payment",
      note: "Replaces this payment with what you enter here.",
      amount: payment.amount,
      sourceId: payment.sourceWalletId,
      date: payment.date,
      save: (values) => saving(() => correctPayment(payment.transactionId, values), "Payment corrected"),
    });
  }

  function undo(payment: Payment) {
    confirm(
      "Undo this payment?",
      `${formatCurrency(payment.amount)} goes back to ${payment.sourceName} and is owed again on ${plan!.wallet.name}.`,
      "Undo payment",
      () => act(() => reversePayment(payment.transactionId), "Payment undone"),
    );
  }

  /** What an amount would mean for the schedule as it was before settling. */
  function previewSettlement(items: PlanDetails["beforeSettlement"]) {
    const paid = Object.fromEntries(items.map((item) => [item.number, item.paid]));

    return (amount: number, date: number) => {
      const result = calculateSettlement(items, amount, new Date(date), paid);

      return result.discount
        ? `Discount of ${formatCurrency(result.discount)}`
        : result.extraCharge
          ? `${formatCurrency(result.extraCharge)} recorded as a fee`
          : "Pays exactly what is owed";
    };
  }

  function correctSettlement() {
    setForm({
      title: "Edit settlement",
      note: `Replaces the settlement with what you enter here. Earlier payments stay.`,
      amount: plan!.settlementAmount!,
      sourceId: plan!.settlementSourceId,
      date: plan!.settledAt!,
      allowZero: true,
      preview: previewSettlement(plan!.beforeSettlement),
      save: ({ id, ...values }) =>
        saving(() => editSettlement({ planId, transferId: id, ...values }), "Settlement updated"),
    });
  }

  function settle() {
    const owed = summary.remaining;

    setForm({
      title: "Settle early",
      note: `Enter what ${plan!.wallet.name} actually asks. Owed today: ${formatCurrency(owed)}. Future interest is waived.`,
      amount: owed,
      sourceId: null,
      date: Date.now(),
      allowZero: true,
      preview: previewSettlement(plan!.items),
      save: ({ id, ...values }) =>
        saving(() => settlePlan({ planId, transferId: id, ...values }), "Installment settled"),
    });
  }

  function cancel() {
    Alert.alert(
      "Cancel this installment?",
      "Payments and the purchase stay in your history. Choose what happens to the rest.\n\nRemove balance: the provider collects nothing more.\nKeep on card: the rest becomes ordinary card debt, without future interest.",
      [
        { text: "Back", style: "cancel" },
        { text: "Keep on card", onPress: () => act(() => cancelPlan(planId, "keep"), "Installment cancelled") },
        {
          text: "Remove balance",
          style: "destructive",
          onPress: () => act(() => cancelPlan(planId, "remove"), "Installment cancelled"),
        },
      ],
      { cancelable: true },
    );
  }

  function remove() {
    confirm(
      "Remove this installment?",
      "For one added by mistake. Its interest, fees and added balance are taken back. The purchase and down payment stay as ordinary records.",
      "Remove",
      async () => {
        const message = await run(() => removePlan(planId));
        if (message) return Alert.alert("Not removed", message);
        toast.success({ title: "Installment removed" });
        onBack();
      },
    );
  }

  return (
    <>
      <Screen
        title={plan.name}
        onBack={onBack}
        actions={<IconButton icon="pencil" label="Edit installment" onPress={onEdit} />}
      >
        <View className="gap-3 rounded-3xl bg-surface p-5">
          <View>
            <Text className={LABEL_CLASS}>{active ? "Remaining balance" : STATE_LABELS[summary.state]}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit className="text-3xl font-bold text-text-primary">
              {formatCurrency(active ? summary.remaining : summary.paid)}
            </Text>
            <Text className="text-sm text-text-tertiary">
              {active ? `of ${formatCurrency(total)} total` : "paid towards it"}
              {summary.futureCharges ? ` · ${formatCurrency(summary.futureCharges)} not billed yet` : ""}
            </Text>
          </View>
          <ProgressSegments items={plan.items} />
          <View className="flex-row items-center justify-between">
            <Text className="text-xs text-text-secondary">
              {summary.paidCount} of {plan.items.length} paid
            </Text>
            {active && plan.items.some((item) => item.status === "overdue") ? (
              <StatusBadge status="overdue" />
            ) : null}
          </View>
        </View>

        {active ? (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button title="Pay" size="lg" disabled={billedUnpaid <= 0 || isSaving} onPress={pay} />
            </View>
            <View className="flex-1">
              <Button
                title="Settle early"
                variant="secondary"
                size="lg"
                disabled={summary.remaining <= 0 || isSaving || plan.wallet.isArchived}
                onPress={settle}
              />
            </View>
          </View>
        ) : null}

        <Section title="Details">
          <Row label="Provider" value={`${plan.wallet.name} · ${plan.wallet.creditSubtype === "bnpl" ? "PayLater" : "Credit Card"}`} />
          <Row label="Added as" value={plan.origin === "new" ? "New purchase" : "Existing installment"} />
          {plan.purchase ? <Row label="Purchased" value={formatDate(plan.purchase.date)} /> : null}
          {plan.category ? <Row label="Category" value={plan.category.name} /> : null}
          {plan.purchase?.note ? <Row label="Note" value={plan.purchase.note} /> : null}
          <Row label="Billed" value={plan.billingMode === "statement" ? "On the statement" : "On its own dates"} />
          <Row label="Interest" value={interestLabel(plan)} />
          <Row label="Status" value={STATE_LABELS[summary.state]} />
          {plan.settlementAmount !== null && summary.state === "settled" ? (
            <Row label="Settled for" value={formatCurrency(plan.settlementAmount)} />
          ) : null}
        </Section>

        <Section title="Breakdown">
          {plan.downPayment ? <Row label="Down payment" value={formatCurrency(plan.downPayment)} /> : null}
          <Row label="Principal" value={formatCurrency(summary.principal)} />
          <Row label="Interest" value={formatCurrency(summary.interest)} />
          <Row label="Fees" value={formatCurrency(summary.fees + plan.upfrontFee)} />
          {refunded ? <Row label="Refunded principal" value={formatCurrency(refunded)} /> : null}
          {summary.waived ? <Row label="Waived" value={formatCurrency(summary.waived)} /> : null}
          <Row label="Total" value={formatCurrency(total)} />
          <Row label="Paid" value={formatCurrency(summary.paid)} />
        </Section>

        <Section title="Schedule">
          {plan.items.map((item, index) => (
            <View
              key={item.id}
              accessible
              className={`flex-row items-center gap-3 py-3 ${index ? "border-t border-border" : ""}`}
            >
              <Text className="w-7 text-sm font-bold text-text-tertiary">{item.number}</Text>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-text-primary">
                  {formatCurrency(getItemTotal(item))}
                </Text>
                <Text className="text-xs text-text-tertiary">
                  {item.dueDate !== null ? `Due ${formatDate(item.dueDate)}` : `Billed ${formatDate(item.billingDate)}`}
                  {item.status === "partial" || (item.status === "overdue" && item.paid)
                    ? ` · ${formatCurrency(item.paid)} paid`
                    : ""}
                </Text>
              </View>
              <StatusBadge status={item.status} />
            </View>
          ))}
        </Section>

        <Section title="Payment history">
          {plan.payments.length === 0 ? (
            <Text className="py-3 text-sm text-text-tertiary">No payments yet.</Text>
          ) : (
            plan.payments.map((payment, index) => (
              <View key={payment.transactionId} className={`gap-1 py-3 ${index ? "border-t border-border" : ""}`}>
                <View className="flex-row justify-between gap-3">
                  <Text className="text-sm font-semibold text-text-primary">
                    {formatCurrency(payment.applied)}
                  </Text>
                  <Text className="text-xs text-text-secondary">{formatShortDate(payment.date)}</Text>
                </View>
                <Text className="text-xs text-text-tertiary">
                  {payment.isSettlement ? "Settlement · " : ""}From {payment.sourceName} · payment{" "}
                  {payment.numbers.join(", ")}
                  {payment.applied !== payment.amount ? ` · ${formatCurrency(payment.amount)} sent` : ""}
                </Text>
                {payment.isSettlement || closed ? null : (
                  <View className="flex-row gap-2">
                    <Button title="Correct" variant="ghost" size="sm" onPress={() => correct(payment)} />
                    <Button title="Undo" variant="ghost" size="sm" onPress={() => undo(payment)} />
                  </View>
                )}
              </View>
            ))
          )}
        </Section>

        {summary.state === "settled" ? (
          <Button
            title="Edit settlement"
            variant="secondary"
            disabled={isSaving || plan.wallet.isArchived}
            onPress={correctSettlement}
          />
        ) : null}

        {closed ? (
          <Button
            title={summary.state === "cancelled" ? "Undo cancellation" : "Undo settlement"}
            variant="outline"
            disabled={isSaving}
            onPress={() =>
              confirm(
                "Open this installment again?",
                "Its settlement records are taken back and the schedule returns as it was.",
                "Undo",
                () => act(() => undoSettlement(planId), "Installment reopened"),
              )
            }
          />
        ) : null}

        {active ? (
          <View className="gap-2">
            <Button title="Cancel installment" variant="outline" disabled={isSaving} onPress={cancel} />
            {summary.paid === 0 ? (
              <Button title="Remove (added by mistake)" variant="ghost" disabled={isSaving} onPress={remove} />
            ) : null}
          </View>
        ) : null}
      </Screen>
      <PaymentSheet form={form} wallets={wallets} onClose={() => setForm(null)} />
    </>
  );
}
