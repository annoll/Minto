import { Switch, View } from "react-native";
import { Text } from "@/components/ui/text";
import { palette } from "@/theme";
import { useTheme } from "@/theme/theme-provider";
import type { useImport } from "../hooks/use-import";
import { balanceRows, EntryList, getProblems, listNames, ProblemList } from "./entry-list";
import { Notice, Section, SummaryList } from "./parts";

type Form = ReturnType<typeof useImport>;

/** What will be saved, shown before anything is. */
export function ImportPreview({ form }: { form: Form }) {
  const { colors } = useTheme();
  const { plan, records } = form;
  if (!plan || !records) return null;

  const duplicates = plan.rows.filter((row) => row.status === "duplicate").length;
  const fresh = plan.rows.filter((row) => row.status === "new").length;
  const problems = getProblems(plan.rows);
  const walletName = (id: string) => records.wallets.find((w) => w.id === id)?.name ?? "";

  return (
    <Section title="Preview">
      <SummaryList
        rows={[
          { label: "New", value: String(fresh) },
          { label: "Already recorded", value: String(duplicates) },
          { label: "Can't import", value: String(problems.length) },
          ...balanceRows(form.balanceMode, form.entries, records),
        ]}
      />

      {duplicates > 0 ? (
        <View className="flex-row items-center gap-3 rounded-2xl bg-surface p-4">
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-text-primary">
              Import duplicates too
            </Text>
            <Text className="text-xs text-text-secondary">
              Same wallet, type, amount, day and note as a saved one.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Import duplicates too"
            value={form.includeDuplicates}
            onValueChange={form.setIncludeDuplicates}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor={palette.neutral[0]}
          />
        </View>
      ) : null}

      {plan.unknownWallets.length ? (
        <Notice icon="wallet-outline" tone="warning">
          {`No wallet named ${listNames(plan.unknownWallets)}. Those rows go to ${walletName(form.walletId ?? "") || "the wallet you choose"}.`}
        </Notice>
      ) : null}
      {plan.unknownCategories.length ? (
        <Notice icon="pricetag-outline">
          {`Not in your categories: ${listNames(plan.unknownCategories)}. Those rows go to Other, or to the category without a subcategory.`}
        </Notice>
      ) : null}

      <EntryList entries={form.entries} records={records} />
      <ProblemList title="Not imported" rows={plan.rows} />
    </Section>
  );
}
