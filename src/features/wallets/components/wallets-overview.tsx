import { View } from "react-native";
import { EmptyState } from "../../../components/ui";
import { Text } from "@/components/ui/text";
import type { Wallet } from "../types";
import {
  filterWallets,
  getWalletFilterOptions,
} from "../utils/wallet-filter";
import { RecentHeading } from "@/features/transactions/components/recent-heading";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { useWalletSelection } from "../wallet-selection-store";
import { WALLET_CARD_HEIGHT } from "../utils/card-size";
import { WalletCardCarousel } from "./wallet-card-carousel";
import type { Rect } from "./wallet-details-overlay";
import { WalletFilterBar } from "./wallet-filter-bar";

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
  const { filter, selectedId, setFilter, select } = useWalletSelection();

  if (wallets.length === 0) {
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

  const hasArchived = wallets.some((wallet) => wallet.isArchived);
  // Restoring the last archived wallet removes the "Archived" chip.
  const activeFilter = filter === "archived" && !hasArchived ? "all" : filter;
  const visible = filterWallets(wallets, activeFilter);
  // The first card when nothing is selected, or what was is gone.
  const index = Math.max(visible.findIndex((wallet) => wallet.id === selectedId), 0);
  const selected = visible[index];

  const header = (
    <View className="gap-3 pb-5">
      <WalletCardCarousel
        // A new filter is a new list, so it starts again from its first card.
        key={activeFilter}
        wallets={visible}
        selectedIndex={index}
        onSelectedIndexChange={(next) => visible[next] && select(visible[next].id)}
        onOpenWallet={onOpenWallet}
      />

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
    </View>
  );

  // The negative margin lets rows and cards use the screen's full width.
  return (
    <View className="-mx-5 flex-1">
      {/* Outside the scroll, so it stays put whatever the filter leaves. */}
      <View className="px-5 pb-3 pt-4">
        <WalletFilterBar
          options={getWalletFilterOptions(hasArchived)}
          value={activeFilter}
          onChange={setFilter}
        />
      </View>

      {selected ? (
        <TransactionList
          walletId={selected.id}
          version={selected.updatedAt}
          header={header}
          heading={<RecentHeading />}
          bottomInset={bottomInset}
          fade
        />
      ) : (
        // As tall as a card, so the screen keeps its shape.
        <View className="items-center justify-center px-5" style={{ height: WALLET_CARD_HEIGHT }}>
          <Text className="text-center text-sm text-text-secondary">
            No wallets to show here yet.
          </Text>
        </View>
      )}
    </View>
  );
}
