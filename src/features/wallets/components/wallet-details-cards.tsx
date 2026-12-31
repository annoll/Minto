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

/** A statement period: its name and dates, the amount, then two short notes. */
function CycleBlock({
  title,
  period,
  amount,
  note,
  aside,
  highlight = false,
}: {
  title: string;
  period: string;
  amount: string;
  note: string;
  aside?: string;
  /** Colors the note, for money that is still to be paid. */
  highlight?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-3">
        <Text className={LABEL_CLASS}>{title}</Text>
        <Text className="text-xs text-text-tertiary">{period}</Text>
      </View>
      <Amount value={amount} className="text-xl font-bold text-text-primary" />
      <View className="flex-row flex-wrap justify-between gap-x-3">
        <Text
          className={`text-sm ${highlight ? "font-semibold" : ""}`}
          style={{ color: highlight ? colors.expense : colors.textSecondary }}
        >
          {note}
        </Text>
        {aside ? <Text className="text-sm text-text-tertiary">{aside}</Text> : null}
      </View>
    </View>
  );
}

const formatPeriod = (from: Date, to: Date) =>
  `${formatShortDate(from)} – ${formatShortDate(to)}`;

/** The last statement and whether it is paid, over the cycle still open. */
function Statements({ wallet, billingDay }: { wallet: Wallet; billingDay: number }) {
  const today = new Date();
  const closing = getLastClosing(billingDay, today);
  const { transactions, isLoading, error } = useTransactions({
    walletId: wallet.id,
    since: closing.getTime(),
    version: wallet.updatedAt,
  });

  // A wrong amount would be worse than none.
  if (isLoading || error) return null;

  const { from, closed, amount, remaining, due, current } = getStatementBalance({
    walletId: wallet.id,
    balance: wallet.balance,
    billingDay,
    dueDay: wallet.dueDay,
    transactions,
    today,
  });
  const isPastDue = due !== null && daysBetween(today, due) < 0;

  return (
    <Card style={{ padding: 16, borderRadius: 24, gap: 12 }}>
      <CycleBlock
        title="Last statement"
        period={formatPeriod(from, closed)}
        amount={formatCurrency(amount)}
        note={
          amount === 0
            ? "Nothing to pay"
            : remaining === 0
              ? "Paid"
              : `${formatCurrency(remaining)} left to pay`
        }
        aside={
          remaining > 0 && due
            ? `${isPastDue ? "Was due" : "Due"} ${formatShortDate(due)}`
            : undefined
        }
        highlight={remaining > 0}
      />

      <View className="h-px bg-border" />

      <CycleBlock
        title="Current cycle"
        period={formatPeriod(current.from, current.closes)}
        amount={formatCurrency(current.spent)}
        note="Spent so far"
        aside={current.due ? `Due ${formatShortDate(current.due)}` : undefined}
      />
    </Card>
  );
}

/** Without a statement day there are no periods to show. */
function StatementCard({ wallet }: { wallet: Wallet }) {
  if (wallet.billingDay) {
    return <Statements wallet={wallet} billingDay={wallet.billingDay} />;
  }

  const { due } = getStatementDates(null, wallet.dueDay, new Date());

  return (
    <Card style={{ padding: 16, borderRadius: 24, gap: 4 }}>
      {due ? (
        <Text className="text-sm font-semibold text-text-primary">
          Due {formatShortDate(due)}
        </Text>
      ) : null}
      <Text className="text-sm text-text-secondary">
        Add a statement day in Edit wallet to see your statements.
      </Text>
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
