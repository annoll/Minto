import { Switch, View } from "react-native";
import { Text } from "@/components/ui/text";
import { TransactionRow } from "@/components/ui/transaction-row";
import { describeTransaction } from "@/features/transactions/utils/describe-transaction";
import { formatCurrency, formatDate } from "@/lib/utils";
import { palette } from "@/theme";
import { useTheme } from "@/theme/theme-provider";
import type { useImport } from "../hooks/use-import";
import { toPreviewEntry } from "../utils/preview-entry";
import { Notice, Section, SummaryList } from "./parts";

const SHOWN_ROWS = 20;
const SHOWN_PROBLEMS = 10;

type Form = ReturnType<typeof useImport>;

const listNames = (names: string[]) =>
  names.length > 5 ? `${names.slice(0, 5).join(", ")} and ${names.length - 5} more` : names.join(", ");

/** What will be saved, shown before anything is. */
export function ImportPreview({ form }: { form: Form }) {
  const { colors } = useTheme();
  const { plan, records } = form;
  if (!plan || !records) return null;

  const duplicates = plan.rows.filter((row) => row.status === "duplicate").length;
  const fresh = plan.rows.filter((row) => row.status === "new").length;
  const problems = plan.rows.flatMap((row) =>
    row.status === "invalid" || row.status === "skipped" ? [row] : [],
  );
  const walletName = (id: string) => records.wallets.find((w) => w.id === id)?.name ?? "";

  return (
    <Section title="Preview">
      <SummaryList
        rows={[
          { label: "New", value: String(fresh) },
          { label: "Already recorded", value: String(duplicates) },
          { label: "Can't import", value: String(problems.length) },
          ...(form.balanceMode === "update"
            ? [...form.changes].map(([id, change]) => ({
                label: `${walletName(id)} balance`,
                value: `${change > 0 ? "+" : ""}${formatCurrency(change)}`,
              }))
            : [{ label: "Wallet balances", value: "Unchanged" }]),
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

      {form.entries.length ? (
        <View className="rounded-2xl bg-surface px-4 py-2">
          {form.entries.slice(0, SHOWN_ROWS).map((entry, index) => {
            const row = describeTransaction(
              toPreviewEntry(entry, String(index), records.wallets, records.categories),
            );

            return (
              <TransactionRow
                key={index}
                title={row.title}
                subtitle={[row.subtitle, formatDate(entry.date)].filter(Boolean).join(" · ")}
                amount={row.amount}
                icon={row.icon}
                color={row.color ?? colors.textSecondary}
                highlight={entry.type === "income"}
              />
            );
          })}
          {form.entries.length > SHOWN_ROWS ? (
            <Text className="py-2 text-center text-xs text-text-secondary">
              {`and ${form.entries.length - SHOWN_ROWS} more`}
            </Text>
          ) : null}
        </View>
      ) : null}

      {problems.length ? (
        <View className="gap-1 rounded-2xl bg-surface p-4">
          <Text className="text-sm font-semibold text-text-primary">Not imported</Text>
          {problems.slice(0, SHOWN_PROBLEMS).map((row) => (
            <Text key={row.line} className="text-xs leading-5 text-text-secondary">
              {`Line ${row.line}: ${row.reason}`}
            </Text>
          ))}
          {problems.length > SHOWN_PROBLEMS ? (
            <Text className="text-xs text-text-tertiary">
              {`and ${problems.length - SHOWN_PROBLEMS} more`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Section>
  );
}
