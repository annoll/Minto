import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { Text } from "@/components/ui/text";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils/format-currency";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { usePlan } from "../hooks/use-plan";
import { isChangeable, updatePlan } from "../services/plan-actions";
import type { PlanDetails } from "../services/plan-queries";
import { addMonth, readMoney, toRows, type FormRow } from "../utils/form";
import { installmentErrorMessage } from "../utils/error-message";
import { Screen } from "./parts";
import { ScheduleEditor } from "./schedule-editor";

function Fields({
  plan,
  save,
}: {
  plan: PlanDetails;
  save: (action: () => Promise<unknown>) => Promise<string | undefined>;
}) {
  const [coming] = useState(() =>
    plan.summary.state === "active"
      ? plan.items.filter((item) => isChangeable(item, Date.now()))
      : [],
  );
  const [name, setName] = useState(plan.name);
  const [rows, setRows] = useState<FormRow[]>(() => toRows(coming));
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const ownDates = plan.billingMode === "own_dates";
  const target = coming.reduce((sum, item) => sum + item.principalAmount, 0);
  const typed = rows.reduce((sum, row) => sum + (parseMoneyToCentavos(row.principal) ?? 0), 0);

  function addRow() {
    const last = rows[rows.length - 1];
    setRows([
      ...rows,
      {
        billingDate: addMonth(last.billingDate),
        dueDate: last.dueDate === null ? null : addMonth(last.dueDate),
        principal: "",
        interest: "",
        fee: "",
      },
    ]);
  }

  async function submit() {
    setIsSaving(true);
    let message: string | undefined;

    try {
      const future = rows.map((row) => ({
        billingDate: row.billingDate,
        dueDate: row.dueDate,
        principalAmount: readMoney(row.principal, "principal"),
        interestAmount: readMoney(row.interest, "interest"),
        feeAmount: readMoney(row.fee, "fee"),
      }));
      message = await save(() => updatePlan(plan.id, { name, future }));
    } catch (reason) {
      message = installmentErrorMessage(reason);
    }

    if (message) {
      setError(message);
      setIsSaving(false);
    }
  }

  return (
    <>
      <Input label="Name" value={name} onChangeText={setName} maxLength={40} />
      {coming.length ? (
        <>
          <Text className="text-sm text-text-secondary">
            Only payments not billed yet can change. Their principal must total{" "}
            {formatCurrency(target)}; now {formatCurrency(typed)}.
          </Text>
          <ScheduleEditor
            rows={rows}
            firstNumber={coming[0].number}
            ownDates={ownDates}
            onChange={(next) => {
              setRows(next);
              setError(undefined);
            }}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button title="Add payment" variant="outline" onPress={addRow} />
            </View>
            <View className="flex-1">
              <Button
                title="Remove last"
                variant="outline"
                disabled={rows.length <= 1}
                onPress={() => setRows(rows.slice(0, -1))}
              />
            </View>
          </View>
        </>
      ) : (
        <Text className="text-sm text-text-secondary">There are no coming payments to change.</Text>
      )}
      {error ? <Text className="text-sm text-expense">{error}</Text> : null}
      <Button title="Save changes" size="lg" loading={isSaving} onPress={submit} />
    </>
  );
}

/** Renames a plan and changes the payments still to come. */
export function EditPlanForm({ planId, onClose }: { planId: string; onClose: () => void }) {
  const toast = useToast();
  const { plan, loadError, run } = usePlan(planId);

  return (
    <Screen title="Edit installment" onBack={onClose}>
      {plan ? (
        <Fields
          plan={plan}
          save={async (action) => {
            const message = await run(action);
            if (!message) {
              toast.success({ title: "Installment updated" });
              onClose();
            }

            return message;
          }}
        />
      ) : loadError || plan === null ? (
        <EmptyState title="Installment not found" description={loadError ?? "It may have been removed."} />
      ) : (
        <LoadingState />
      )}
    </Screen>
  );
}
