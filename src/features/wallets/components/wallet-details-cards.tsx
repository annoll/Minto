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
import { formatDayOfMonth } from "@/features/wallets/utils/format-day-of-month";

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
    </Card>
  );
}

type StatementItemProps = {
  icon: "receipt-outline" | "calendar-outline" | "repeat-outline";
  label: string;
  value: string;
};

function StatementItem({ icon, label, value }: StatementItemProps) {
  const { colors } = useTheme();

  return (
    <View className="flex-1 items-center gap-2">
      <View
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: colors.primarySubtle }}
      >
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>

      <View className="items-center">
        <Text className="text-xs text-text-secondary">{label}</Text>
        <Text className="text-base font-semibold text-text-primary">{value}</Text>
      </View>
    </View>
  );
}

/** Statement day, due day and billing cycle, from left to right. */
function StatementCard({ wallet }: { wallet: Wallet }) {
  return (
    <Card style={{ padding: 20 }}>
      <View className="flex-row">
        <StatementItem
          icon="receipt-outline"
          label="Statement"
          value={wallet.billingDay ? formatDayOfMonth(wallet.billingDay) : "Not set"}
        />
        <StatementItem
          icon="calendar-outline"
          label="Due"
          value={wallet.dueDay ? formatDayOfMonth(wallet.dueDay) : "Not set"}
        />
        <StatementItem icon="repeat-outline" label="Cycle" value="Monthly" />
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
