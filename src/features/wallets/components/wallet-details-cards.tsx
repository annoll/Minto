import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, ProgressBar, Text } from "@/components/ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTheme } from "@/theme/theme-provider";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import { useWalletFlow } from "@/features/wallets/hooks/use-wallet-flow";
import type { Wallet } from "@/features/wallets/types";
import {
  getCreditUsage,
  type CreditUsageLevel,
} from "@/features/wallets/utils/credit-usage";
import {
  getLastClosing,
  getStatementBalance,
} from "@/features/wallets/utils/statement-balance";
import { getStatementDates } from "@/features/wallets/utils/statement-dates";
import { daysBetween, formatCurrency, formatShortDate } from "@/lib/utils";
import { WalletStatistics } from "./wallet-statistics";

const LABEL_CLASS =
  "text-xs font-semibold uppercase tracking-wider text-text-secondary";

function Amount({
  value,
  className,
  color,
}: {
  value: string;
  className: string;
  color?: string;
}) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      className={className}
      style={color ? { color } : undefined}
    >
      {value}
    </Text>
  );
}

function StatisticsLink({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={12}
      className="flex-row items-center gap-1 active:opacity-60"
    >
      <Text className="text-sm font-semibold" style={{ color: colors.primaryText }}>
        See statistics
      </Text>
      <Ionicons name="chevron-forward" size={14} color={colors.primaryText} />
    </Pressable>
  );
}

type FlowCardProps = { wallet: Wallet; onSeeStatistics: () => void };

/** What came in and went out of the wallet. */
function FlowCard({ wallet, onSeeStatistics }: FlowCardProps) {
  const { colors } = useTheme();
  const flow = useWalletFlow(wallet.id, wallet.updatedAt);
  const columns = [
    { label: "Income", value: flow.income, color: colors.income },
    { label: "Expense", value: flow.expense, color: colors.expense },
  ];

  return (
    <Card style={{ padding: 16, gap: 12, borderRadius: 24 }}>
      <View className="flex-row gap-4">
        {columns.map((column) => (
          <View key={column.label} className="flex-1 gap-1">
            <Text className="text-xs text-text-secondary">{column.label}</Text>
            <Amount
              value={formatCurrency(column.value)}
              className="text-lg font-semibold"
              color={column.color}
            />
          </View>
        ))}
      </View>

      <View className="flex-row justify-end border-t border-border pt-3">
        <StatisticsLink onPress={onSeeStatistics} />
      </View>
    </Card>
  );
}

/** Credit used on the left, credit limit on the right, progress bar below. */
function CreditCard({ wallet, onSeeStatistics }: FlowCardProps) {
  const { colors } = useTheme();
  const usage = getCreditUsage(wallet.balance, wallet.creditLimit);

  const levelColors: Record<CreditUsageLevel, string> = {
    normal: colors.primary,
    warning: colors.warning,
    danger: colors.expense,
  };

  return (
    <Card style={{ padding: 16, gap: 12, borderRadius: 24 }}>
      <View className="flex-row items-center justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className={LABEL_CLASS}>Credit used</Text>
          <Amount
            value={formatCurrency(usage.used)}
            className="text-xl font-bold text-text-primary"
          />
        </View>

        <View className="flex-1 items-end gap-1">
          <Text className={LABEL_CLASS}>Credit limit</Text>
          {usage.limit !== null ? (
            <Amount
              value={formatCurrency(usage.limit)}
              className="text-xl font-bold"
              color={colors.primaryText}
            />
          ) : (
            <Text className="text-lg text-text-tertiary">Not set</Text>
          )}
        </View>
      </View>

      {usage.percent !== null && usage.limit !== null ? (
        <ProgressBar
          progress={usage.percent}
          color={levelColors[usage.level]}
          trackColor={colors.border}
          height={8}
          accessibilityLabel={`Credit used, ${formatCurrency(usage.used)} of ${formatCurrency(usage.limit)}`}
        />
      ) : null}

      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-sm text-text-secondary">
          {usage.available === null
            ? ""
            : usage.available >= 0
              ? `${formatCurrency(usage.available)} left`
              : `${formatCurrency(-usage.available)} over limit`}
        </Text>
        <StatisticsLink onPress={onSeeStatistics} />
      </View>
    </Card>
  );
}

type StatementItemProps = {
  label: string;
  value: string;
  subtext?: string;
};

/** A calendar icon and label on top, a large value, and a muted note below. */
function StatementItem({ label, value, subtext }: StatementItemProps) {
  const { colors } = useTheme();

  return (
    <View className="flex-1 gap-1">
      <View className="flex-row items-center gap-2">
        <Ionicons name="calendar-outline" size={18} color={colors.primaryText} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className={`flex-1 ${LABEL_CLASS}`}
        >
          {label}
        </Text>
      </View>

      <Text numberOfLines={1} className="text-xl font-bold text-text-primary">
        {value}
      </Text>

      {subtext ? (
        <Text numberOfLines={1} className="text-sm text-text-tertiary">
          {subtext}
        </Text>
      ) : null}
    </View>
  );
}

/** What the last statement asked for, and whether it has been paid. */
function StatementBalance({ wallet, billingDay }: { wallet: Wallet; billingDay: number }) {
  const { colors } = useTheme();
  const today = new Date();
  const closing = getLastClosing(billingDay, today);
  const { transactions, isLoading, error } = useTransactions({
    walletId: wallet.id,
    since: closing.getTime(),
    version: wallet.updatedAt,
  });

  // A wrong amount would be worse than none.
  if (isLoading || error) return null;

  const { amount, remaining, due } = getStatementBalance({
    walletId: wallet.id,
    balance: wallet.balance,
    billingDay,
    dueDay: wallet.dueDay,
    transactions,
    today,
  });
  const isPastDue = due !== null && daysBetween(today, due) < 0;
  const status =
    amount === 0 ? "Nothing to pay" : remaining === 0 ? "Paid" : `${formatCurrency(remaining)} left to pay`;

  return (
    <View className="gap-1 border-b border-border pb-3">
      <Text className={LABEL_CLASS}>Statement balance</Text>
      <Amount value={formatCurrency(amount)} className="text-xl font-bold text-text-primary" />
      <View className="flex-row flex-wrap justify-between gap-x-3">
        <Text
          className="text-sm font-semibold"
          style={{ color: remaining > 0 ? colors.expense : colors.textSecondary }}
        >
          {status}
        </Text>
        <Text className="text-sm text-text-tertiary">
          {remaining > 0 && due
            ? `${isPastDue ? "Was due" : "Due"} ${formatShortDate(due)}`
            : `Closed ${formatShortDate(closing)}`}
        </Text>
      </View>
    </View>
  );
}

/** Statement day on the left, due day on the right, with the next dates. */
function StatementCard({ wallet }: { wallet: Wallet }) {
  const { closes, due } = getStatementDates(
    wallet.billingDay,
    wallet.dueDay,
    new Date(),
  );
  const daysAfter = closes && due ? daysBetween(closes, due) : null;

  return (
    <Card style={{ padding: 16, borderRadius: 24, gap: 12 }}>
      {wallet.billingDay ? (
        <StatementBalance wallet={wallet} billingDay={wallet.billingDay} />
      ) : null}

      <View className="flex-row">
        <StatementItem
          label="Statement"
          value={wallet.billingDay ? `Day ${wallet.billingDay}` : "Not set"}
          subtext={closes ? `Closes ${formatShortDate(closes)}` : undefined}
        />

        <View className="mx-4 w-px self-stretch bg-border" />

        <StatementItem
          label={daysAfter !== null ? `Due · ${daysAfter}d after` : "Due"}
          value={wallet.dueDay ? `Day ${wallet.dueDay}` : "Not set"}
          subtext={due ? `Pay by ${formatShortDate(due)}` : undefined}
        />
      </View>
    </Card>
  );
}

/** The wallet's numbers, with its statistics in a bottom sheet. */
export function WalletDetailsCards({ wallet }: { wallet: Wallet }) {
  const [showStatistics, setShowStatistics] = useState(false);
  const open = () => setShowStatistics(true);

  return (
    <View className="gap-3">
      {wallet.type === "credit" ? (
        <>
          <CreditCard wallet={wallet} onSeeStatistics={open} />
          <StatementCard wallet={wallet} />
        </>
      ) : (
        <FlowCard wallet={wallet} onSeeStatistics={open} />
      )}

      <BottomSheet
        scrollable
        visible={showStatistics}
        onClose={() => setShowStatistics(false)}
      >
        <WalletStatistics wallet={wallet} />
      </BottomSheet>
    </View>
  );
}
