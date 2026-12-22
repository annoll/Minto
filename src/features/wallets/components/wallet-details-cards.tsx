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
import { formatShortDate, getStatementDates } from "@/features/wallets/utils/statement-dates";

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-text-secondary";

function Amount({ value, className }: { value: string; className: string }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
      className={className}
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
              className="text-2xl font-bold text-text-primary"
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
  icon: "receipt-outline" | "calendar-outline";
  label: string;
  value: string;
  subtext?: string;
};

/** An icon beside a small label, a bold value and a muted note. */
function StatementItem({ icon, label, value, subtext }: StatementItemProps) {
  const { colors } = useTheme();

  return (
    <View className="flex-1 flex-row items-center gap-3">
      <Ionicons name={icon} size={24} color={colors.primary} />

      <View className="flex-1">
        <Text className="text-xs text-text-secondary">{label}</Text>
        <Text numberOfLines={1} className="text-base font-bold text-text-primary">
          {value}
        </Text>
        {subtext ? (
          <Text numberOfLines={1} className="text-xs text-text-tertiary">
            {subtext}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Statement day on the left, due day on the right, with the next dates. */
function StatementCard({ wallet }: { wallet: Wallet }) {
  const { closes, due } = getStatementDates(wallet.billingDay, wallet.dueDay, new Date());

  return (
    <Card style={{ padding: 20 }}>
      <View className="flex-row gap-4">
        <StatementItem
          icon="receipt-outline"
          label="Statement"
          value={wallet.billingDay ? `Day ${wallet.billingDay}` : "Not set"}
          subtext={closes ? `Closes ${formatShortDate(closes)}` : undefined}
        />
        <StatementItem
          icon="calendar-outline"
          label="Due"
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
