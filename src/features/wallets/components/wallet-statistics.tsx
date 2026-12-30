import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { DonutChart } from "@/components/ui/chart";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import type { Wallet } from "@/features/wallets/types";
import { formatCurrency } from "@/lib/utils/format-currency";
import { getPeriodStart, type Period } from "@/lib/utils/period";
import { useTheme } from "@/theme/theme-provider";
import { getWalletStatistics, type CashflowBucket } from "../utils/wallet-statistics";

const PERIODS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
] as const;

const CHART_HEIGHT = 112;

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="gap-3 rounded-3xl bg-surface-secondary p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="text-sm font-semibold text-text-primary">
          {title}
        </Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      <Text className="text-xs text-text-secondary">{label}</Text>
      <Text className="text-xs font-semibold text-text-primary">{value}</Text>
    </View>
  );
}

/** A pair of bars for each day, week or month. */
function CashflowBars({ buckets }: { buckets: readonly CashflowBucket[] }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...buckets.flatMap((bucket) => [bucket.moneyIn, bucket.moneyOut]));
  // Any amount shows at least a sliver.
  const heightOf = (value: number) =>
    value > 0 ? Math.max(3, (value / max) * CHART_HEIGHT) : 0;

  return (
    // The legend under it reads out the totals.
    <View
      className="flex-row"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {buckets.map((bucket, index) => (
        <View key={index} className="flex-1 items-center gap-1">
          <View
            className="w-full flex-row items-end justify-center gap-0.5 border-b border-border"
            style={{ height: CHART_HEIGHT + 1 }}
          >
            {[
              { value: bucket.moneyIn, color: colors.income },
              { value: bucket.moneyOut, color: colors.expense },
            ].map((bar) => (
              <View
                key={bar.color}
                className="w-2 rounded-t-full"
                style={{ height: heightOf(bar.value), backgroundColor: bar.color }}
              />
            ))}
          </View>
          <Text className="text-xs text-text-tertiary">{bucket.label}</Text>
        </View>
      ))}
    </View>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text numberOfLines={1} className="text-xs text-text-secondary">
        {label}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className="text-base font-semibold text-text-primary"
      >
        {value}
      </Text>
      {note ? (
        <Text numberOfLines={1} className="text-xs text-text-tertiary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/** Cashflow, spending by category and a few numbers about one wallet. */
export function WalletStatistics({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<Period>("month");
  // Loads the longest reach once, so switching periods is instant. In early
  // January the week starts before the year does.
  const since = Math.min(getPeriodStart("week"), getPeriodStart("year"));
  const { transactions, isLoading, error } = useTransactions({
    walletId: wallet.id,
    since,
    version: wallet.updatedAt,
  });

  const isCredit = wallet.type === "credit";
  const stats = getWalletStatistics(transactions, {
    walletId: wallet.id,
    isCredit,
    period,
  });
  const inLabel = isCredit ? "Paid" : "Income";
  const outLabel = isCredit ? "Spent" : "Expense";
  const net = stats.moneyIn - stats.moneyOut;

  const slices = stats.top.map((category) => ({
    name: category.name,
    value: category.total,
    color: category.color ?? colors.primary,
  }));

  if (stats.rest > 0) {
    slices.push({
      // "Other" is also a category, which would read as the same thing.
      name: slices.some((slice) => slice.name === "Other") ? "The rest" : "Others",
      value: stats.rest,
      color: colors.borderStrong,
    });
  }

  const percentOf = (value: number) => `${Math.round((value / stats.moneyOut) * 100)}%`;
  const hasTransfers = stats.transfersIn > 0 || stats.transfersOut > 0;

  return (
    <View className="gap-3 pb-1">
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="flex-1 text-lg font-bold text-text-primary">
          Statistics
        </Text>
        <View style={{ width: 168 }}>
          <SegmentedControl
            size="xs"
            accessibilityLabel="Period of the statistics"
            options={PERIODS}
            value={period}
            onChange={setPeriod}
          />
        </View>
      </View>

      {error ? (
        <Text className="text-sm text-text-secondary">{error}</Text>
      ) : isLoading ? null : (
        <>
          <Section
            title="Cashflow"
            aside={
              // A card's payments less its spending isn't money gained.
              isCredit ? null : (
                <Text
                  accessibilityLabel={`Net ${formatCurrency(net)}`}
                  className="text-sm font-semibold"
                  style={{ color: net < 0 ? colors.expense : colors.income }}
                >
                  {net > 0 ? "+" : ""}
                  {formatCurrency(net)}
                </Text>
              )
            }
          >
            <CashflowBars buckets={stats.buckets} />
            <View className="flex-row flex-wrap gap-x-4 gap-y-1">
              <Legend color={colors.income} label={inLabel} value={formatCurrency(stats.moneyIn)} />
              <Legend color={colors.expense} label={outLabel} value={formatCurrency(stats.moneyOut)} />
            </View>
          </Section>

          <Section title="Breakdown">
            {slices.length ? (
              <View className="flex-row items-center gap-4">
                <DonutChart
                  segments={slices}
                  size={68}
                  thickness={11}
                  trackColor={colors.border}
                  accessibilityLabel={`Spending by category: ${slices
                    .map((slice) => `${slice.name} ${percentOf(slice.value)}`)
                    .join(", ")}`}
                />
                <View className="flex-1 gap-2">
                  {slices.map((slice) => (
                    <View key={slice.name} className="flex-row items-center gap-1.5">
                      <View
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <Text numberOfLines={1} className="flex-1 text-xs text-text-primary">
                        {slice.name}
                      </Text>
                      <Text className="text-xs text-text-secondary">
                        {percentOf(slice.value)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <Text className="text-xs text-text-secondary">No expenses this {period}</Text>
            )}
          </Section>

          <Section title={`This ${period}`}>
            <View className="flex-row gap-3">
              <Stat label="Avg. per day" value={formatCurrency(stats.averagePerDay)} />
              <Stat
                label="Biggest expense"
                value={stats.biggest ? formatCurrency(stats.biggest.amount) : "—"}
                note={stats.biggest?.categoryName ?? undefined}
              />
              <Stat label="Transactions" value={String(stats.count)} />
            </View>
          </Section>

          {/* A credit card's transfers are its payments, shown under Cashflow. */}
          {!isCredit && hasTransfers ? (
            <Section title="Transfers">
              <View className="flex-row gap-3">
                <Stat label="Received" value={formatCurrency(stats.transfersIn)} />
                <Stat label="Sent" value={formatCurrency(stats.transfersOut)} />
              </View>
              <Text className="text-xs text-text-tertiary">
                Between your wallets, so not counted as income or expense.
              </Text>
            </Section>
          ) : null}
        </>
      )}
    </View>
  );
}
