import { useRef, useState } from "react";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast";
import { centavosToInput } from "@/features/wallets/utils/centavos-to-input";
import { parseMoneyToCentavos } from "@/features/wallets/utils/parse-money";
import { createId } from "@/lib/utils";
import { getDayStart, type Period } from "@/lib/utils/period";
import { useBudgetPeriodStore } from "../budget-period-store";
import { removeBudget, saveBudget } from "../services/budget-service";
import { sumSpending } from "../utils/spending";
import { useBudgets } from "./use-budgets";

/** The set budget screen's fields and saving them. `onDone` closes it. */
export function useBudgetForm(categoryId: string, onDone: () => void) {
  const toast = useToast();
  const listPeriod = useBudgetPeriodStore((state) => state.period);
  const showPeriod = useBudgetPeriodStore((state) => state.setPeriod);
  const [period, setPeriod] = useState(listPeriod);
  // Only what was changed; the rest comes from the saved budget.
  const [draft, setDraft] = useState<{
    amount?: string;
    repeats?: boolean;
    countFrom?: "period" | "later";
  }>({});
  const [saveError, setSaveError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Stops a second tap from saving twice.
  const isBusy = useRef(false);
  const { overview, expenses, loadedPeriod, error: loadError } = useBudgets(period);

  const found = overview?.items.find((item) => item.category.id === categoryId);
  // Another period's numbers must not fill in this one.
  const item = loadedPeriod === period ? found : undefined;
  const budget = item?.budget ?? null;
  const amount = draft.amount ?? (budget === null ? "" : centavosToInput(budget));
  const repeats = draft.repeats ?? item?.repeats ?? true;
  const since = item?.since ?? null;
  const countFrom = draft.countFrom ?? (since === null ? "period" : "later");
  // What "spent" would be with the choice on screen, before it is saved.
  const start = countFrom === "later" ? (since ?? getDayStart()) : null;
  const spent = item
    ? (sumSpending(expenses, start === null ? {} : { [categoryId]: start })[categoryId] ?? 0)
    : 0;
  const centavos = parseMoneyToCentavos(amount) ?? 0;
  const canSubmit = !!item && centavos > 0 && !isSaving;

  function changePeriod(next: Period) {
    setPeriod(next);
    setDraft({});
    setSaveError(undefined);
  }

  async function run(action: () => Promise<void>, message: string) {
    if (isBusy.current) return;
    isBusy.current = true;
    setIsSaving(true);

    try {
      await action();
      showPeriod(period);
      toast.success({ title: message });
      onDone();
    } catch {
      isBusy.current = false;
      setIsSaving(false);
      setSaveError("Couldn't save. Please try again.");
    }
  }

  function submit() {
    if (!canSubmit) return;

    run(
      () =>
        saveBudget({
          id: createId("bdg"),
          categoryId,
          period,
          amount: centavos,
          repeats,
          countFrom: draft.countFrom,
        }),
      "Budget saved",
    );
  }

  function confirmRemove() {
    Alert.alert(
      "Remove this budget?",
      "Your transactions stay as they are.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => run(() => removeBudget(categoryId, period), "Budget removed"),
        },
      ],
      { cancelable: true },
    );
  }

  return {
    category: found?.category,
    isLoaded: !!overview,
    period,
    changePeriod,
    amount,
    changeAmount: (value: string) => {
      setDraft((current) => ({ ...current, amount: value }));
      setSaveError(undefined);
    },
    repeats,
    changeRepeats: (value: boolean) =>
      setDraft((current) => ({ ...current, repeats: value })),
    spent,
    since,
    countFrom,
    changeCountFrom: (value: "period" | "later") =>
      setDraft((current) => ({ ...current, countFrom: value })),
    hasBudget: budget !== null,
    isReady: !!item,
    error: saveError ?? loadError,
    canSubmit,
    isSaving,
    submit,
    confirmRemove,
  };
}
