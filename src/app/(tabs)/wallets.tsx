import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, LoadingState } from "../../components/ui";
import { ScreenHeader } from "../../components/layout/screen-header";
import {
  getOverviewSpacing,
  getWalletCardWidth,
  WALLET_CARD_HEIGHT,
} from "../../features/wallets/utils/card-size";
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

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Set when another tab asks for a wallet's details, such as a due reminder.
  const { open } = useLocalSearchParams<{ open?: string }>();

  useEffect(() => {
    if (!open || isLoading) return;

    const wallet = wallets.find((item) => item.id === open);
    // Not there yet when this tab's list is older than the wallet.
    if (!wallet) return;

    // Cleared, so coming back to this tab doesn't open it again.
    router.setParams({ open: undefined });

    // No card was tapped, so it grows from about where the selected one sits.
    const spacing = getOverviewSpacing(windowHeight);
    setDetails({
      wallet,
      origin: {
        x: (windowWidth - getWalletCardWidth(windowWidth)) / 2,
        y: insets.top + 216 + spacing.top + spacing.gap,
        width: getWalletCardWidth(windowWidth),
        height: WALLET_CARD_HEIGHT,
      },
    });
  }, [open, isLoading, wallets, router, windowWidth, windowHeight, insets.top]);

  // The latest copy of the open wallet, so a deleted transaction shows in its
  // balance. A deleted wallet keeps its last copy while the details close.
  const detailsWallet = details
    ? (wallets.find((wallet) => wallet.id === details.wallet.id) ?? details.wallet)
    : null;

  function openWalletForm() {
    router.push("/wallets/create");
  }

  function editWallet(wallet: Wallet) {
    setDetails(null);
    router.push({ pathname: "/wallets/edit/[id]", params: { id: wallet.id } });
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
            title="Account"
            size="hero"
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
            onAddWallet={openWalletForm}
            onOpenWallet={openWalletDetails}
            // Room to scroll past the floating tab bar.
            bottomInset={insets.bottom + 110}
          />
        )}
      </View>

      {details && detailsWallet ? (
        <WalletDetailsOverlay
          wallet={detailsWallet}
          wallets={wallets}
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
