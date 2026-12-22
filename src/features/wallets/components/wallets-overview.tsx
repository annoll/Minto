import { useState } from "react";
import { View } from "react-native";
import { EmptyState } from "../../../components/ui";
import type { Wallet } from "../types";
import { WalletBalance } from "./wallet-balance";
import { WalletCardArc } from "./wallet-card-arc";
import type { Rect } from "./wallet-details-overlay";

/** Above this many wallets the page dots would stop being useful. */
const MAX_DOTS = 10;

type WalletsOverviewProps = {
  wallets: Wallet[];
  onAddWallet?: () => void;
  onOpenWallet?: (wallet: Wallet, rect: Rect) => void;
};

export function WalletsOverview({ wallets, onAddWallet, onOpenWallet }: WalletsOverviewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (wallets.length === 0) {
    return (
      <EmptyState
        title="No wallets yet"
        description="Add a wallet to start tracking your money."
        actionLabel="Add your first wallet"
        onAction={onAddWallet}
      />
    );
  }

  const index = Math.min(selectedIndex, wallets.length - 1);

  return (
    // The bottom padding lifts the whole block above the vertical center.
    <View className="flex-1 flex-row items-center pb-36">
      <View className="flex-1 pr-2">
        <WalletBalance wallet={wallets[index]} />
      </View>

      <WalletCardArc
        wallets={wallets}
        selectedIndex={index}
        onSelectedIndexChange={setSelectedIndex}
        onOpenWallet={onOpenWallet}
      />

      {wallets.length <= MAX_DOTS && wallets.length > 1 ? (
        <View className="ml-1 items-center gap-1.5">
          {wallets.map((wallet, dotIndex) => (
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
  );
}
