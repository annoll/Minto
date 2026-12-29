/** What a file would add, and the rows it can't. */
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { TransactionRow } from "@/components/ui/transaction-row";
import { describeTransaction } from "@/features/transactions/utils/describe-transaction";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useTheme } from "@/theme/theme-provider";
import type { ImportRecords } from "../services/import-source";
import { getWalletChanges, type ImportEntry, type PlannedRow } from "../utils/import-plan";
import { toPreviewEntry } from "../utils/preview-entry";
import type { BalanceMode } from "./balance-choice";

const SHOWN_ROWS = 20;
const SHOWN_PROBLEMS = 10;

export const listNames = (names: string[]) =>
  names.length > 5
    ? `${names.slice(0, 5).join(", ")} and ${names.length - 5} more`
    : names.join(", ");

/** Summary lines telling how each wallet's balance ends up. */
export function balanceRows(
  mode: BalanceMode,
  entries: readonly ImportEntry[],
  records: ImportRecords,
) {
  if (mode === "keep") return [{ label: "Wallet balances", value: "Unchanged" }];

  return [...getWalletChanges(entries)].map(([id, change]) => ({
    label: `${records.wallets.find((wallet) => wallet.id === id)?.name ?? ""} balance`,
    value: `${change > 0 ? "+" : ""}${formatCurrency(change)}`,
  }));
}

export function EntryList({
  entries,
  records,
}: {
  entries: readonly ImportEntry[];
  records: ImportRecords;
}) {
  const { colors } = useTheme();
  if (!entries.length) return null;

  return (
    <View className="rounded-2xl bg-surface px-4 py-2">
      {entries.slice(0, SHOWN_ROWS).map((entry, index) => {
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
      {entries.length > SHOWN_ROWS ? (
        <Text className="py-2 text-center text-xs text-text-secondary">
          {`and ${entries.length - SHOWN_ROWS} more`}
        </Text>
      ) : null}
    </View>
  );
}

export const getProblems = (rows: readonly PlannedRow[]) =>
  rows.flatMap((row) =>
    row.status === "invalid" || row.status === "skipped" ? [row] : [],
  );

export function ProblemList({ title, rows }: { title: string; rows: readonly PlannedRow[] }) {
  const problems = getProblems(rows);
  if (!problems.length) return null;

  return (
    <View className="gap-1 rounded-2xl bg-surface p-4">
      <Text className="text-sm font-semibold text-text-primary">{title}</Text>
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
  );
}
