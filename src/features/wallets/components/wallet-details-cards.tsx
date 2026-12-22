import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, ProgressBar, Text } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";
import { useWalletFlow } from "@/features/wallets/hooks/use-wallet-flow";
import type { Wallet } from "@/features/wallets/types";
import {
  getCreditUsage,
  type CreditUsageLevel,
} from "@/features/wallets/utils/credit-usage";
import { formatCentavos } from "@/features/wallets/utils/format-centavos";
import {
  daysBetween,
  formatShortDate,
  getStatementDates,
} from "@/features/wallets/utils/statement-dates";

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

/** Net balance on the left, income and expense on the right. */
function BalanceCard({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const flow = useWalletFlow(wallet.id);

  return (
    <Card style={{ padding: 20 }}>
      <View className="flex-row items-center justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className={LABEL_CLASS}>Net balance</Text>
          <Amount
            value={formatCentavos(wallet.balance)}
            className="text-2xl font-bold text-text-primary"
          />
        </View>

        <View className="items-end gap-3">
          <View className="items-end">
            <Text className="text-xs text-text-secondary">Income</Text>
            <Text
              className="text-lg font-semibold"
              style={{ color: colors.income }}
            >
              {formatCentavos(flow.income)}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-xs text-text-secondary">Expense</Text>
            <Text
              className="text-lg font-semibold"
              style={{ color: colors.expense }}
            >
              {formatCentavos(flow.expense)}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

/** Credit used on the left, credit limit on the right, progress bar below. */
function CreditCard({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const usage = getCreditUsage(wallet.balance, wallet.creditLimit);

  const levelColors: Record<CreditUsageLevel, string> = {
    normal: colors.primary,
    warning: colors.warning,
    danger: colors.expense,
  };

  return (
    <Card style={{ padding: 20, gap: 16 }}>
      <View className="flex-row items-center justify-between gap-4">
        <View className="flex-1 gap-1">
          <Text className={LABEL_CLASS}>Credit used</Text>
          <Amount
            value={formatCentavos(usage.used)}
            className="text-2xl font-bold text-text-primary"
          />
        </View>

        <View className="flex-1 items-end gap-1">
          <Text className={LABEL_CLASS}>Credit limit</Text>
          {usage.limit !== null ? (
            <Amount
              value={formatCentavos(usage.limit)}
              className="text-2xl font-bold"
              color={colors.primary}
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
          accessibilityLabel={`Credit used, ${formatCentavos(usage.used)} of ${formatCentavos(usage.limit)}`}
        />
      ) : null}

      {usage.available !== null ? (
        <Text className="-mt-1 text-sm text-text-secondary">
          {usage.available >= 0
            ? `${formatCentavos(usage.available)} left`
            : `${formatCentavos(-usage.available)} over limit`}
        </Text>
      ) : null}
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
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className={`flex-1 ${LABEL_CLASS}`}
        >
          {label}
        </Text>
      </View>

      <Text numberOfLines={1} className="text-2xl font-bold text-text-primary">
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

/** Statement day on the left, due day on the right, with the next dates. */
function StatementCard({ wallet }: { wallet: Wallet }) {
  const { closes, due } = getStatementDates(
    wallet.billingDay,
    wallet.dueDay,
    new Date(),
  );
  const daysAfter = closes && due ? daysBetween(closes, due) : null;

  return (
    <Card style={{ padding: 20 }}>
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

export function WalletDetailsCards({ wallet }: { wallet: Wallet }) {
  if (wallet.type === "credit") {
    return (
      <View className="gap-4">
        <CreditCard wallet={wallet} />
        <StatementCard wallet={wallet} />
      </View>
    );
  }

  return <BalanceCard wallet={wallet} />;
}
