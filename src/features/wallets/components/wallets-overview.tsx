import { useState } from "react";
import { View } from "react-native";
import { EmptyState } from "../../../components/ui";
import { Text } from "@/components/ui/text";
import type { Wallet } from "../types";
import { ARC_DROP, ARC_HEIGHT, ARC_TOP_INSET } from "../utils/arc-layout";
import {
  filterWallets,
  getWalletFilterOptions,
  type WalletFilter,
} from "../utils/wallet-filter";
import { RecentHeading } from "@/features/transactions/components/recent-heading";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { TransactionsEmptyState } from "@/features/transactions/components/transactions-empty-state";
import { WalletBalance } from "./wallet-balance";
import { WalletCardArc } from "./wallet-card-arc";
import type { Rect } from "./wallet-details-overlay";
import { WalletFilterBar } from "./wallet-filter-bar";

/** Above this many wallets the page dots would stop being useful. */
const MAX_DOTS = 10;

type WalletsOverviewProps = {
  wallets: Wallet[];
  /** Reloads the wallets after their balances change. */
  onWalletsChanged: () => void;
  onAddWallet?: () => void;
  onOpenWallet?: (wallet: Wallet, rect: Rect) => void;
  /** Space the floating tab bar covers at the bottom. */
  bottomInset?: number;
};

export function WalletsOverview({
  wallets,
  onWalletsChanged,
  onAddWallet,
  onOpenWallet,
  bottomInset = 0,
}: WalletsOverviewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filter, setFilter] = useState<WalletFilter>("all");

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
  const index = Math.max(Math.min(selectedIndex, visible.length - 1), 0);

  function changeFilter(next: WalletFilter) {
    setFilter(next);
    setSelectedIndex(0);
  }

  return (
    <View className="flex-1">
      {/* The arc has empty space above its highest card, so pull the row up
          to sit the chips just under the screen header. */}
      <View className="flex-row items-center" style={{ marginTop: 12 - ARC_TOP_INSET }}>
        <View className="flex-1 justify-center pr-2" style={{ height: ARC_HEIGHT }}>
          {/* Lines up with the highest card on the arc. */}
          <View style={{ position: "absolute", top: ARC_TOP_INSET, left: 0, right: 8 }}>
            <WalletFilterBar
              options={getWalletFilterOptions(hasArchived)}
              value={activeFilter}
              onChange={changeFilter}
            />
          </View>

          {visible.length > 0 ? (
            <WalletBalance
              wallet={visible[index]}
              wallets={wallets}
              onChanged={onWalletsChanged}
            />
          ) : (
            <Text className="text-sm text-text-secondary">
              No wallets to show here yet.
            </Text>
          )}
        </View>

        {/* Moved down on its own, so the chips and balance stay where they are. */}
        <View className="flex-row items-center" style={{ top: ARC_DROP }}>
          {visible.length > 0 ? (
            <WalletCardArc
              // A new filter is a new list, so the arc starts again from the top.
              key={activeFilter}
              wallets={visible}
              selectedIndex={index}
              onSelectedIndexChange={setSelectedIndex}
              onOpenWallet={onOpenWallet}
            />
          ) : null}

          {visible.length <= MAX_DOTS && visible.length > 1 ? (
            <View className="ml-1 items-center gap-1.5">
              {visible.map((wallet, dotIndex) => (
                <View
                  key={wallet.id}
                  className={
                    dotIndex === index
                      ? "h-4 w-1 rounded-full bg-text-primary"
                      : "h-1 w-1 rounded-full bg-text-primary opacity-25"
                  }
                />
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* The selected wallet's transactions fill the space left under the arc,
          down behind the tab bar. The negative margin lets rows use the
          screen's full width. */}
      <View className="-mx-5 flex-1">
        <RecentHeading />

        <View className="flex-1 justify-center">
          {visible.length > 0 ? (
            <TransactionList
              // Each wallet starts with its own rows, scrolled to the top.
              key={visible[index].id}
              walletId={visible[index].id}
              version={visible[index].updatedAt}
              bottomInset={bottomInset}
              fade
            />
          ) : (
            <View style={{ paddingBottom: bottomInset }}>
              <TransactionsEmptyState />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
