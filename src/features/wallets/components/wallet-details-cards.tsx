import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, ProgressBar, Text } from "@/components/ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTheme } from "@/theme/theme-provider";
import { getStatementInstallments } from "@/features/installments/services/statement-installments";
import {
  getUnbilledFrom,
  getUnbilledPrincipal,
} from "@/features/installments/services/unbilled-principal";
import { WalletInstallments } from "@/features/installments/components/wallet-installments";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";
import { useWalletFlow } from "@/features/wallets/hooks/use-wallet-flow";
import type { Wallet } from "@/features/wallets/types";
import {
  getCreditUsage,
  type CreditUsageLevel,
} from "@/features/wallets/utils/credit-usage";
import {
  getLastCycleStart,
  getStatements,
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

/** A calendar icon, a label and the days it covers, over what is in it. */
function CycleHeading({ label, from, to }: { label: string; from?: Date; to?: Date }) {
  const { colors } = useTheme();

  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name="calendar-outline" size={18} color={colors.primaryText} />
      <Text className={`flex-1 ${LABEL_CLASS}`}>{label}</Text>
      {from && to ? (
        <Text className="text-xs text-text-tertiary">
          {formatShortDate(from)} – {formatShortDate(to)}
        </Text>
      ) : null}
    </View>
  );
}

/** The cycle still open, which matters most, over the last statement. */
function Cycles({ wallet, billingDay }: { wallet: Wallet; billingDay: number }) {
  const { colors } = useTheme();
  const today = new Date();
  const { transactions, isLoading, error } = useTransactions({
    walletId: wallet.id,
    since: getLastCycleStart(billingDay, today).getTime(),
    version: wallet.updatedAt,
  });

  // A wrong amount would be worse than none.
  if (isLoading || error) return null;

  const { last, current } = getStatements({
    walletId: wallet.id,
    balance: wallet.balance,
    createdAt: wallet.createdAt,
    billingDay,
    dueDay: wallet.dueDay,
    transactions,
    today,
    ...getStatementInstallments(wallet.id),
    // Billed after the closing day itself.
    unbilled: getUnbilledPrincipal(wallet.id, getUnbilledFrom(billingDay, today)),
  });
  const isPastDue = !!last?.due && daysBetween(today, last.due) < 0;

  return (
    <Card style={{ padding: 16, borderRadius: 24, gap: 12 }}>
      <View className="gap-1">
        <CycleHeading label="Current cycle" from={current.from} to={current.to} />
        <Amount
          value={formatCurrency(current.spent)}
          className="text-2xl font-bold text-text-primary"
        />
        <Text className="text-sm text-text-tertiary">
          Still open. Final amount on {formatShortDate(current.to)}.
        </Text>
      </View>

      <View className="h-px bg-border" />

      <View className="gap-1">
        <CycleHeading label="Last statement" from={last?.from} to={last?.to} />
        {last ? (
          <>
            <Amount
              value={formatCurrency(last.amount)}
              className="text-xl font-bold text-text-primary"
            />
            <View className="flex-row flex-wrap justify-between gap-x-3">
              <Text
                className="text-sm font-semibold"
                style={{ color: last.remaining > 0 ? colors.expense : colors.textSecondary }}
              >
                {last.amount === 0
                  ? "Nothing to pay"
                  : last.remaining === 0
                    ? "Paid"
                    : `${formatCurrency(last.remaining)} left to pay`}
              </Text>
              {last.remaining > 0 && last.due ? (
                <Text className="text-sm text-text-tertiary">
                  {isPastDue ? "Was due" : "Due"} {formatShortDate(last.due)}
                </Text>
              ) : null}
            </View>
          </>
        ) : (
          <Text className="text-sm text-text-tertiary">
            No statement yet. The first one closes {formatShortDate(current.to)}.
          </Text>
        )}
      </View>
    </Card>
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
    <Card style={{ padding: 16, borderRadius: 24 }}>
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
          {wallet.billingDay ? (
            <Cycles wallet={wallet} billingDay={wallet.billingDay} />
          ) : null}
          <WalletInstallments
            walletId={wallet.id}
            version={wallet.updatedAt}
            isArchived={wallet.isArchived}
          />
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
