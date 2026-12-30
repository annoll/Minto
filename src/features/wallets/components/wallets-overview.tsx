import { useState } from "react";
import { View } from "react-native";
import { EmptyState } from "../../../components/ui";
import { Text } from "@/components/ui/text";
import type { Wallet } from "../types";
import {
  filterWallets,
  getWalletFilterOptions,
  type WalletFilter,
} from "../utils/wallet-filter";
import { RecentHeading } from "@/features/transactions/components/recent-heading";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { TransactionsEmptyState } from "@/features/transactions/components/transactions-empty-state";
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

  // Everything above the rows, so the whole screen scrolls together.
  const header = (
    <View className="gap-3">
      <View className="px-5">
        <WalletFilterBar
          options={getWalletFilterOptions(hasArchived)}
          value={activeFilter}
          onChange={changeFilter}
        />
      </View>

      {visible.length > 0 ? (
        <WalletCardCarousel
          // A new filter is a new list, so it starts again from the first card.
          key={activeFilter}
          wallets={visible}
          selectedIndex={index}
          onSelectedIndexChange={setSelectedIndex}
          onOpenWallet={onOpenWallet}
        />
      ) : (
        <Text className="px-5 py-8 text-center text-sm text-text-secondary">
          No wallets to show here yet.
        </Text>
      )}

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

      <RecentHeading />
    </View>
  );
  const selected = visible[index];

  // The negative margin lets rows and cards use the screen's full width.
  return (
    <View className="-mx-5 mt-3 flex-1">
      {selected ? (
        <TransactionList
          walletId={selected.id}
          version={selected.updatedAt}
          header={header}
          bottomInset={bottomInset}
          fade
        />
      ) : (
        <View>
          {header}
          <TransactionsEmptyState />
        </View>
      )}
    </View>
  );
}
