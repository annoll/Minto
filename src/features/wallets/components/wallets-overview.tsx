import { ScrollView, useWindowDimensions, View } from "react-native";
import { EmptyState } from "../../../components/ui";
import type { Wallet } from "../types";
import { getOverviewSpacing, getWalletCardWidth } from "../utils/card-size";
import { useWalletSelection } from "../wallet-selection-store";
import { WalletBalanceHero } from "./wallet-balance-hero";
import { WalletCardCarousel } from "./wallet-card-carousel";
import { WalletCardShadow } from "./wallet-card-shadow";
import type { Rect } from "./wallet-details-overlay";

/** Above this many wallets the page dots would stop being useful. */
const MAX_DOTS = 10;

type WalletsOverviewProps = {
  wallets: Wallet[];
  onAddWallet?: () => void;
  onOpenWallet?: (wallet: Wallet, rect: Rect) => void;
  /** Space the floating tab bar covers at the bottom. */
  bottomInset?: number;
};

export function WalletsOverview({
  wallets,
  onAddWallet,
  onOpenWallet,
  bottomInset = 0,
}: WalletsOverviewProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const spacing = getOverviewSpacing(windowHeight);
  const { selectedId, select } = useWalletSelection();
  const visible = wallets.filter((wallet) => !wallet.isArchived);
  // The first card when nothing is selected, or what was is gone.
  const index = Math.max(visible.findIndex((wallet) => wallet.id === selectedId), 0);
  const selected = visible[index];

  if (!selected) {
    return (
      // In the middle of what the tab bar leaves free.
      <View className="flex-1 justify-center" style={{ paddingBottom: bottomInset }}>
        <EmptyState
          plain
          icon="wallet-outline"
          title="No wallets yet"
          description="Add your cash, bank or e-wallet to see your balance and track where your money goes."
          actionLabel="Add your first wallet"
          onAction={onAddWallet}
        />
      </View>
    );
  }

  return (
    // The negative margin lets the cards use the screen's full width. It only
    // scrolls on a screen too short for both.
    <ScrollView
      className="-mx-5 flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: spacing.top, paddingBottom: bottomInset }}
    >
      <WalletBalanceHero wallet={selected} />

      <View style={{ marginTop: spacing.gap }}>
        <WalletCardCarousel
          wallets={visible}
          selectedIndex={index}
          onSelectedIndexChange={(next) => visible[next] && select(visible[next].id)}
          onOpenWallet={onOpenWallet}
        />
        <View className="-mt-2 items-center">
          <WalletCardShadow width={getWalletCardWidth(windowWidth)} />
        </View>
      </View>

      {visible.length <= MAX_DOTS && visible.length > 1 ? (
        <View className="flex-row justify-center gap-1.5">
          {visible.map((wallet, dotIndex) => (
            <View
              key={wallet.id}
              className={
                dotIndex === index
                  ? "h-1 w-4 rounded-full bg-text-primary"
                  : "h-1 w-1 rounded-full bg-text-primary opacity-25"
              }
            />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
