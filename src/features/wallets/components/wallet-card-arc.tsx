import { useEffect, useRef, type ComponentRef } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { useTheme } from "../../../theme/theme-provider";
import { fontFamily } from "../../../theme/tokens";
import { getWalletIconName } from "../data/wallet-appearance";
import { isWalletBrandKey } from "../data/wallet-brands";
import { WALLET_TYPE_LABELS } from "../data/wallet-types";
import { getReadableTextColor } from "../utils/readable-text-color";
import { WalletBrandLogo } from "./wallet-brand-logo";
import type { Rect } from "./wallet-details-overlay";
import type { Wallet } from "../types";
import {
  ARC_HEIGHT,
  ARC_ITEM_SPACING,
  ARC_WIDTH,
  CARD_HEIGHT,
  CARD_WIDTH,
  clampIndex,
  getArcPlacement,
  getSettleIndex,
} from "../utils/arc-layout";

/** How many cards on each side of the selected one are kept on screen. */
const VISIBLE_RANGE = 3;

function settleTo(position: SharedValue<number>, target: number) {
  "worklet";

  position.value = withTiming(target, {
    duration: 260,
    easing: Easing.out(Easing.cubic),
  });
}

type ArcCardProps = {
  wallet: Wallet;
  index: number;
  selected: boolean;
  position: SharedValue<number>;
  onSelect: () => void;
  onOpen?: (wallet: Wallet, rect: Rect) => void;
};

function ArcCard({ wallet, index, selected, position, onSelect, onOpen }: ArcCardProps) {
  const { colors } = useTheme();
  const pressableRef = useRef<ComponentRef<typeof View>>(null);
  const activeColor = wallet.styleColor ?? colors.primary;
  const idleColor = colors.borderStrong;
  const onActiveColor = getReadableTextColor(activeColor);
  const idleTextColor = colors.textSecondary;

  const cardStyle = useAnimatedStyle(() => {
    const offset = index - position.value;
    const placement = getArcPlacement(offset);
    const distance = Math.min(Math.abs(offset), 1);

    return {
      opacity: placement.opacity,
      zIndex: Math.round(10 - Math.abs(offset)),
      backgroundColor: interpolateColor(
        distance,
        [0, 1],
        [activeColor, idleColor],
      ),
      transform: [
        { translateX: placement.x },
        { translateY: placement.y },
        { rotate: `${placement.rotate}deg` },
        { scale: placement.scale },
      ],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(index - position.value), 1);

    return {
      color: interpolateColor(distance, [0, 1], [onActiveColor, idleTextColor]),
    };
  });

  // Ionicons can't animate its color safely, so two icons cross-fade instead.
  const selectedIconStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(Math.abs(index - position.value), 1),
  }));

  const idleIconStyle = useAnimatedStyle(() => ({
    opacity: Math.min(Math.abs(index - position.value), 1),
  }));

  const iconName = getWalletIconName(wallet.styleIcon);

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 0,
          top: (ARC_HEIGHT - CARD_HEIGHT) / 2,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          borderRadius: 16,
        },
        cardStyle,
      ]}
    >
      <Pressable
        ref={pressableRef}
        onPress={() => {
          // A tap on the selected card opens its details; any other card
          // is brought to the center first.
          if (!selected || !onOpen) {
            onSelect();
            return;
          }

          pressableRef.current?.measureInWindow((x, y, width, height) =>
            onOpen(wallet, { x, y, width, height }),
          );
        }}
        accessibilityRole="button"
        accessibilityLabel={`${wallet.name} wallet`}
        accessibilityState={{ selected }}
        style={{ flex: 1, padding: 8, justifyContent: "space-between" }}
      >
        {isWalletBrandKey(wallet.styleBrand) ? (
          <WalletBrandLogo brand={wallet.styleBrand} size={22} radius={6} />
        ) : (
          <View style={{ width: 18, height: 18 }}>
            <Animated.View style={[{ position: "absolute" }, selectedIconStyle]}>
              <Ionicons name={iconName} size={18} color={onActiveColor} />
            </Animated.View>

            <Animated.View style={[{ position: "absolute" }, idleIconStyle]}>
              <Ionicons name={iconName} size={18} color={idleTextColor} />
            </Animated.View>
          </View>
        )}

        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <Animated.Text
            numberOfLines={1}
            style={[
              {
                flexShrink: 1,
                fontSize: 11,
                fontFamily: fontFamily.semibold,
                fontWeight: "normal",
              },
              textStyle,
            ]}
          >
            {wallet.name}
          </Animated.Text>

          <Animated.Text
            numberOfLines={1}
            style={[
              { marginLeft: 4, fontSize: 9, fontFamily: fontFamily.regular },
              textStyle,
            ]}
          >
            {WALLET_TYPE_LABELS[wallet.type]}
          </Animated.Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

type WalletCardArcProps = {
  wallets: Wallet[];
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  /** Called with the card's position in the window when the selected card is tapped. */
  onOpenWallet?: (wallet: Wallet, rect: Rect) => void;
};

export function WalletCardArc({
  wallets,
  selectedIndex,
  onSelectedIndexChange,
  onOpenWallet,
}: WalletCardArcProps) {
  const position = useSharedValue(selectedIndex);
  const startPosition = useSharedValue(0);
  const lastIndex = Math.max(wallets.length - 1, 0);

  // If wallets disappear (for example one is archived), pull the arc back.
  useEffect(() => {
    if (position.value > lastIndex) {
      settleTo(position, lastIndex);
    }
  }, [lastIndex, position]);

  // Keep the React state in sync with whichever card is nearest the center.
  useAnimatedReaction(
    () => Math.round(position.value),
    (current, previous) => {
      if (current !== previous) {
        scheduleOnRN(onSelectedIndexChange, current);
      }
    },
  );

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onActivate: () => {
      startPosition.value = position.value;
    },
    onUpdate: (event) => {
      position.value = clampIndex(
        startPosition.value - event.translationY / ARC_ITEM_SPACING,
        lastIndex,
      );
    },
    onDeactivate: (event) => {
      settleTo(position, getSettleIndex(position.value, event.velocityY, lastIndex));
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ width: ARC_WIDTH, height: ARC_HEIGHT }}>
        {wallets.map((wallet, index) =>
          Math.abs(index - selectedIndex) <= VISIBLE_RANGE ? (
            <ArcCard
              key={wallet.id}
              wallet={wallet}
              index={index}
              selected={index === selectedIndex}
              position={position}
              onSelect={() => settleTo(position, index)}
              onOpen={onOpenWallet}
            />
          ) : null,
        )}
      </View>
    </GestureDetector>
  );
}
