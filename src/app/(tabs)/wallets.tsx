import { useRef, useState, type ComponentRef } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, LoadingState } from "../../components/ui";
import { ScreenHeader } from "../../components/layout/screen-header";
import {
  WalletDetailsOverlay,
  type Rect,
} from "../../features/wallets/components/wallet-details-overlay";
import { WalletsOverview } from "../../features/wallets/components/wallets-overview";
import type { Wallet } from "../../features/wallets/types";
import { useWallets } from "../../features/wallets/hooks/use-wallets";
import { useTheme } from "../../theme/theme-provider";

export default function WalletsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { wallets, isLoading, error, reload } = useWallets();
  const hostRef = useRef<ComponentRef<typeof View>>(null);
  const [details, setDetails] = useState<{ wallet: Wallet; origin: Rect } | null>(null);

  // The latest copy of the open wallet, so a deleted transaction shows in its
  // balance. A deleted wallet keeps its last copy while the details close.
  const detailsWallet = details
    ? (wallets.find((wallet) => wallet.id === details.wallet.id) ?? details.wallet)
    : null;

  function openWalletForm() {
    router.push("/wallet-form");
  }

  function editWallet(wallet: Wallet) {
    setDetails(null);
    router.push({ pathname: "/wallet-form", params: { id: wallet.id } });
  }

  // The card's position is measured in the window, so shift it to be
  // relative to this screen before the overlay grows from it.
  function openWalletDetails(wallet: Wallet, rect: Rect) {
    hostRef.current?.measureInWindow((hostX, hostY) => {
      setDetails({
        wallet,
        origin: { ...rect, x: rect.x - hostX, y: rect.y - hostY },
      });
    });
  }

  return (
    <View
      ref={hostRef}
      collapsable={false}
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

      <View className="flex-1">
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <EmptyState title="Couldn't load wallets" description={error} />
        ) : (
          <WalletsOverview
            wallets={wallets}
            onWalletsChanged={reload}
            onAddWallet={openWalletForm}
            onOpenWallet={openWalletDetails}
            // The list scrolls behind the floating tab bar.
            bottomInset={insets.bottom + 110}
          />
        )}
      </View>

      {details && detailsWallet ? (
        <WalletDetailsOverlay
          wallet={detailsWallet}
          origin={details.origin}
          onClosed={() => {
            setDetails(null);
            reload();
          }}
          onEdit={editWallet}
          onUndone={reload}
        />
      ) : null}
    </View>
  );
}
