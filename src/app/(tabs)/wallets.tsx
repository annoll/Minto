import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, LoadingState } from "../../components/ui";
import { ScreenHeader } from "../../components/layout/screen-header";
import { WalletsOverview } from "../../features/wallets/components/wallets-overview";
import { useWallets } from "../../features/wallets/hooks/use-wallets";
import { useTheme } from "../../theme/theme-provider";

export default function WalletsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { wallets, isLoading, error } = useWallets();

  function openWalletForm() {
    router.push("/wallet-form");
  }

  return (
    <View
      className="flex-1 bg-background px-5"
      style={{ paddingTop: insets.top + 12 }}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <ScreenHeader
            title="Wallets"
            subtitle="Track where your money lives."
            size="large"
          />
        </View>

        <Pressable
          onPress={openWalletForm}
          accessibilityRole="button"
          accessibilityLabel="Add wallet"
          className="h-11 flex-row items-center gap-1.5 rounded-full bg-surface px-4"
        >
          <Ionicons name="add" size={20} color={colors.textPrimary} />
          <Text className="text-sm font-semibold text-text-primary">
            Add wallet
          </Text>
        </Pressable>
      </View>

      {/* Leaves room for the floating tab bar at the bottom. */}
      <View className="flex-1" style={{ paddingBottom: insets.bottom + 110 }}>
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <EmptyState title="Couldn't load wallets" description={error} />
        ) : (
          <WalletsOverview wallets={wallets} onAddWallet={openWalletForm} />
        )}
      </View>
    </View>
  );
}
