import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  View,
  useWindowDimensions,
} from "react-native";
import { useFocusEffect } from "expo-router";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { IconButton } from "@/components/ui";
import { useTabBarStore } from "@/components/navigation/tab-bar-store";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { getWalletIconName } from "@/features/wallets/data/wallet-appearance";
import { isWalletBrandKey } from "@/features/wallets/data/wallet-brands";
import { WALLET_TYPE_LABELS } from "@/features/wallets/data/wallet-types";
import { useWalletActions } from "@/features/wallets/hooks/use-wallet-actions";
import type { Wallet } from "@/features/wallets/types";
import { getReadableTextColor } from "@/features/wallets/utils/readable-text-color";
import { useTheme } from "@/theme/theme-provider";
import { RecentHeading } from "@/features/transactions/components/recent-heading";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { WalletBrandLogo } from "./wallet-brand-logo";
import { WalletCardFace } from "./wallet-card-face";
import { WalletDetailsCards } from "./wallet-details-cards";

export type Rect = { x: number; y: number; width: number; height: number };

const HEADER_HEIGHT = 44;
const CARD_HEIGHT = 196;
const SIDE_PADDING = 20;
/** Matches the corner radius of the cards on the arc. */
const ORIGIN_RADIUS = 16;
const TARGET_RADIUS = 24;

type WalletDetailsOverlayProps = {
  wallet: Wallet;
  /** Where the tapped card is, relative to this overlay's parent. */
  origin: Rect;
  /** Called after the closing animation has finished. */
  onClosed: () => void;
  onEdit: (wallet: Wallet) => void;
  /** Called when an archive is undone, which can be after this has closed. */
  onUndone: () => void;
};

/** The small card as it looks on the arc. It fades out as the big one fades in. */
function MiniFace({ wallet, color }: { wallet: Wallet; color: string }) {
  const textColor = getReadableTextColor(color);

  return (
    <View style={{ flex: 1, padding: 8, justifyContent: "space-between" }}>
      {isWalletBrandKey(wallet.styleBrand) ? (
        <WalletBrandLogo brand={wallet.styleBrand} size={22} radius={6} />
      ) : (
        <Ionicons
          name={getWalletIconName(wallet.styleIcon)}
          size={18}
          color={textColor}
        />
      )}

      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 1,
            fontSize: 11,
            fontWeight: "600",
            color: textColor,
          }}
        >
          {wallet.name}
        </Text>
        <Text
          numberOfLines={1}
          style={{ marginLeft: 4, fontSize: 9, color: textColor }}
        >
          {WALLET_TYPE_LABELS[wallet.type]}
        </Text>
      </View>
    </View>
  );
}

/**
 * Wallet details that open from the tapped card on the same screen: the card
 * grows from where it was into the header card. The details load after that, so
 * that the work never drops frames from the morph, then fade in.
 * Mount it to open it; it calls `onClosed` when it has shrunk back.
 */
export function WalletDetailsOverlay({
  wallet,
  origin,
  onClosed,
  onEdit,
  onUndone,
}: WalletDetailsOverlayProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();

  const progress = useSharedValue(0);
  const isClosing = useRef(false);

  const color = wallet.styleColor ?? colors.primary;
  const targetWidth = windowWidth - SIDE_PADDING * 2;
  const headerTop = insets.top + 12;
  const cardTop = headerTop + HEADER_HEIGHT + 16;
  const startScale = origin.width / targetWidth;

  const [isSettled, setIsSettled] = useState(false);
  const reveal = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(
      1,
      getTimingConfig("moderate", "standard"),
      (finished) => {
        // Not finished if it was closed on the way.
        if (finished) scheduleOnRN(setIsSettled, true);
      },
    );
  }, [progress]);

  useEffect(() => {
    if (isSettled) {
      reveal.value = withTiming(1, getTimingConfig("normal", "enter"));
    }
  }, [isSettled, reveal]);

  // The tab bar slides away while the details are open and comes back as they close.
  const setTabBarHidden = useTabBarStore((store) => store.setHidden);

  useEffect(() => {
    setTabBarHidden(true);

    return () => setTabBarHidden(false);
  }, [setTabBarHidden]);

  const close = useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    setTabBarHidden(false);

    progress.value = withTiming(
      0,
      getTimingConfig("moderate", "standard"),
      (finished) => {
        if (finished) scheduleOnRN(onClosed);
      },
    );
  }, [progress, onClosed, setTabBarHidden]);

  // Archiving, restoring and deleting all close the details when they succeed.
  const actions = useWalletActions(wallet, close, onUndone);

  // Only while this screen is in front, so Back on a transaction's details
  // doesn't close the wallet underneath it instead.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          close();
          return true;
        },
      );

      return () => subscription.remove();
    }, [close]),
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [0, 1], Extrapolation.CLAMP),
  }));

  const cardStyle = useAnimatedStyle(() => ({
    left: interpolate(progress.value, [0, 1], [origin.x, SIDE_PADDING]),
    top: interpolate(progress.value, [0, 1], [origin.y, cardTop]),
    width: interpolate(progress.value, [0, 1], [origin.width, targetWidth]),
    height: interpolate(progress.value, [0, 1], [origin.height, CARD_HEIGHT]),
    borderRadius: interpolate(
      progress.value,
      [0, 1],
      [ORIGIN_RADIUS, TARGET_RADIUS],
    ),
  }));

  // The big card face is laid out at its final size and scaled down to start,
  // so the text grows smoothly without re-laying out every frame.
  const bigFaceStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0.25, 0.6],
      [0, 1],
      Extrapolation.CLAMP,
    ),
    transform: [
      { scale: interpolate(progress.value, [0, 1], [startScale, 1]) },
    ],
  }));

  const miniFaceStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.3], [1, 0], Extrapolation.CLAMP),
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.4, 1], [0, 1], Extrapolation.CLAMP),
  }));

  // Fades in once loaded, and out with the card as it closes.
  const contentStyle = useAnimatedStyle(() => ({
    opacity:
      reveal.value *
      interpolate(progress.value, [0.5, 1], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: (1 - reveal.value) * 16 }],
  }));

  return (
    <View
      collapsable={false}
      accessibilityViewIsModal
      style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
    >
      <Animated.View
        style={[
          { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
          { backgroundColor: colors.background },
          backdropStyle,
        ]}
      />

      <Animated.View
        style={[
          {
            position: "absolute",
            top: headerTop,
            left: SIDE_PADDING,
            right: SIDE_PADDING,
            height: HEADER_HEIGHT,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          },
          headerStyle,
        ]}
      >
        <IconButton icon="arrow-back" label="Back" onPress={close} />

        <View style={{ flexDirection: "row", gap: 8 }}>
          <IconButton icon="create" label="Edit wallet" onPress={() => onEdit(wallet)} />
          <IconButton
            icon="trash"
            label="Delete wallet"
            tone="danger"
            onPress={actions.confirmDelete}
          />
          {wallet.isArchived ? (
            <IconButton
              icon="arrow-undo"
              label="Restore wallet"
              onPress={actions.restore}
            />
          ) : (
            <IconButton
              icon="archive"
              label="Archive wallet"
              onPress={actions.confirmArchive}
            />
          )}
        </View>
      </Animated.View>

      <Animated.View
        accessible
        accessibilityLabel={`${wallet.name}, ${WALLET_TYPE_LABELS[wallet.type]}`}
        style={[
          {
            position: "absolute",
            overflow: "hidden",
            backgroundColor: color,
          },
          cardStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              width: targetWidth,
              height: CARD_HEIGHT,
              transformOrigin: "left top",
            },
            bigFaceStyle,
          ]}
        >
          <WalletCardFace
            name={wallet.name}
            typeLabel={WALLET_TYPE_LABELS[wallet.type]}
            color={color}
            icon={wallet.styleIcon}
            brand={
              isWalletBrandKey(wallet.styleBrand) ? wallet.styleBrand : null
            }
          />
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
            miniFaceStyle,
          ]}
        >
          <MiniFace wallet={wallet} color={color} />
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          {
            position: "absolute",
            // The list's fade padding makes up the rest of the gap.
            top: cardTop + CARD_HEIGHT + 4,
            right: 0,
            bottom: 0,
            left: 0,
          },
          contentStyle,
        ]}
      >
        {isSettled ? (
          <TransactionList
            walletId={wallet.id}
            version={wallet.updatedAt}
            bottomInset={insets.bottom + 24}
            fade
            header={
              <View className="gap-5 pb-1">
                <View className="px-5">
                  <WalletDetailsCards wallet={wallet} />
                </View>
                <RecentHeading />
              </View>
            }
          />
        ) : null}
      </Animated.View>
    </View>
  );
}
