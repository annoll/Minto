import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Text } from "@/components/ui/text";
import { useRestoreCsv } from "../hooks/use-restore-csv";
import { BalanceChoice } from "./balance-choice";
import { DataScreen } from "./data-screen";
import { balanceRows, EntryList, getProblems, listNames, ProblemList } from "./entry-list";
import { Notice, Section, SummaryList } from "./parts";

type RestoreCsvViewProps = { onBack: () => void; onRestored: () => void };

export function RestoreCsvView({ onBack, onRestored }: RestoreCsvViewProps) {
  const form = useRestoreCsv(onRestored);
  const { chosen, plan } = form;
  const count = form.entries.length;

  const error = form.error ? (
    <Text accessibilityRole="alert" className="text-sm text-expense">
      {form.error}
    </Text>
  ) : null;

  return (
    <DataScreen
      title="Restore Minto CSV"
      onBack={onBack}
      footer={
        chosen ? (
          <>
            {error}
            <Button
              title={
                count === 0
                  ? "Nothing to restore"
                  : `Restore ${count} ${count === 1 ? "transaction" : "transactions"}`
              }
              size="lg"
              className="rounded-2xl"
              loading={form.busy === "restore"}
              disabled={count === 0 || form.busy !== null}
              onPress={form.restore}
            />
          </>
        ) : null
      }
    >
      {chosen && plan ? (
        <>
          <Section title="File">
            <SummaryList
              rows={[
                { label: "Name", value: chosen.name },
                { label: "Rows", value: String(chosen.file.rows.length) },
              ]}
            />
            <Button
              title="Choose another file"
              variant="ghost"
              loading={form.busy === "choose"}
              disabled={form.busy !== null}
              onPress={form.choose}
            />
          </Section>

          {plan.missingWallets.length ? (
            <Notice icon="wallet-outline" tone="warning">
              {`Add these wallets first, then choose the file again: ${listNames(plan.missingWallets)}.`}
            </Notice>
          ) : null}
          {plan.unknownCategories.length ? (
            <Notice icon="pricetag-outline">
              {`Not in your categories: ${listNames(plan.unknownCategories)}. Those rows go to Other, or to the category without a subcategory.`}
            </Notice>
          ) : null}

          {count > 0 ? (
            <View className="rounded-2xl bg-surface p-4">
              <BalanceChoice
                value={form.balanceMode}
                onChange={form.setBalanceMode}
                adjustmentName="CSV restore"
              />
            </View>
          ) : null}

          <Section title="Preview">
            <SummaryList
              rows={[
                { label: "To add", value: String(count) },
                {
                  label: "Already recorded",
                  value: String(plan.rows.filter((row) => row.status === "duplicate").length),
                },
                { label: "Can't restore", value: String(getProblems(plan.rows).length) },
                ...balanceRows(form.balanceMode, form.entries, chosen.records),
              ]}
            />
            <EntryList entries={form.entries} records={chosen.records} />
            <ProblemList title="Not restored" rows={plan.rows} />
          </Section>
        </>
      ) : (
        <>
          {error}
          <EmptyState
            icon="document-text-outline"
            title="Choose a Minto CSV"
            description="A file made with Export CSV. It adds back the transactions you're missing and leaves the rest alone."
            actionLabel={form.busy === "choose" ? "Opening…" : "Choose file"}
            onAction={form.choose}
          />
        </>
      )}
    </DataScreen>
  );
}
