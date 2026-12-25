import { View } from "react-native";
import { Mascot } from "@/components/ui/mascot";
import { RollingAmount } from "@/components/ui/rolling-amount";
import { Text } from "@/components/ui/text";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { getNetBalance } from "@/features/wallets/utils/net-balance";
import { fontSize } from "@/theme/tokens";

const MASCOT_SIZE = 128;

/** The top of Home: Minto on the left, the net balance on the right. */
export function BalanceHero() {
  const { wallets, isLoading, error } = useWallets();

  return (
    <View className="flex-row items-center gap-1 px-5">
      {/* The animation has empty space around Minto, so it can sit closer to the edge. */}
      <View style={{ marginLeft: -16 }}>
        <Mascot size={MASCOT_SIZE} />
      </View>

      <View className="flex-1 items-end gap-1">
        <Text className="text-sm font-medium text-text-secondary">Net balance</Text>

        {error ? (
          <Text className="text-right text-sm text-expense">
            Couldn't load your balance.
          </Text>
        ) : isLoading ? (
          // Holds the amount's place, so nothing jumps when it arrives.
          <View style={{ height: fontSize["5xl"] * 1.25 }} />
        ) : (
          <RollingAmount value={getNetBalance(wallets)} maxSize={fontSize["5xl"]} />
        )}
      </View>
    </View>
  );
}
