import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Mascot } from "@/components/ui/mascot";
import { RollingAmount } from "@/components/ui/rolling-amount";
import { Text } from "@/components/ui/text";
import { useMascotMood } from "@/features/mascot/hooks/use-mascot-mood";
import { useWornOutfits } from "@/features/mascot/outfit-store";
import { useWallets } from "@/features/wallets/hooks/use-wallets";
import { getNetBalance } from "@/features/wallets/utils/net-balance";
import { formatCurrency } from "@/lib/utils/format-currency";
import { useTheme } from "@/theme/theme-provider";
import { fontSize } from "@/theme/tokens";
import { useHiddenBalance } from "../hooks/use-hidden-balance";

const MASCOT_SIZE = 128;
/** The amount's line, kept by whatever stands in for it, so nothing jumps. */
const AMOUNT_HEIGHT = Math.round(fontSize["5xl"] * 1.25);

/**
 * The top of Home: Minto on the left, the net balance beside it. Tapping
 * Minto opens the wardrobe; tapping the balance hides or shows it.
 */
export function BalanceHero() {
  const { colors } = useTheme();
  const { wallets, isLoading, error } = useWallets();
  const { hidden, toggle } = useHiddenBalance();
  const mood = useMascotMood();
  const outfits = useWornOutfits();
  const router = useRouter();
  const balance = getNetBalance(wallets);
  const isReady = !isLoading && !error && hidden !== null;

  return (
    <View className="flex-row items-center gap-1 px-5">
      {/* The animation has empty space around Minto, so it can sit closer to the edge. */}
      <Pressable
        onPress={() => router.push("/wardrobe")}
        accessibilityRole="button"
        accessibilityLabel="Minto's wardrobe"
        className="active:opacity-80"
        style={{ marginLeft: -16 }}
      >
        <Mascot size={MASCOT_SIZE} mood={mood} outfits={outfits} />
      </Pressable>

      <Pressable
        onPress={toggle}
        disabled={!isReady}
        accessibilityRole="button"
        accessibilityLabel={
          !isReady
            ? "Net balance"
            : hidden
              ? "Net balance, hidden. Show it"
              : `Net balance, ${formatCurrency(balance)}. Hide it`
        }
        className="flex-1 items-start gap-1 active:opacity-70"
      >
        <View className="flex-row items-center gap-1.5">
          <Text className="text-sm font-medium text-text-secondary">Net balance</Text>
          {/* Shows that the amount can be tapped. */}
          {isReady ? (
            <Ionicons
              name={hidden ? "eye-off-outline" : "eye-outline"}
              size={15}
              color={colors.textTertiary}
            />
          ) : null}
        </View>

        {error ? (
          <Text className="text-sm text-expense">
            Couldn't load your balance.
          </Text>
        ) : !isReady ? (
          <View style={{ height: AMOUNT_HEIGHT }} />
        ) : hidden ? (
          <View className="justify-center" style={{ height: AMOUNT_HEIGHT }}>
            <Text
              className="text-text-primary"
              style={{ fontSize: fontSize["4xl"], fontWeight: "700" }}
            >
              ₱ ••••••
            </Text>
          </View>
        ) : (
          <RollingAmount value={balance} maxSize={fontSize["5xl"]} align="left" />
        )}
      </Pressable>
    </View>
  );
}
