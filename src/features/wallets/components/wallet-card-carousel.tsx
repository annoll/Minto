import { useEffect, useRef, type ComponentRef } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { useTheme } from "@/theme/theme-provider";
import { WALLET_TYPE_LABELS } from "../data/wallet-types";
import { isWalletBrandKey } from "../data/wallet-brands";
import { useHiddenAmounts } from "../hidden-amounts-store";
import type { Wallet } from "../types";
import { getCardAmount } from "../utils/card-amount";
import { getWalletCardWidth, WALLET_CARD_HEIGHT } from "../utils/card-size";
import { WalletCardBackground } from "./wallet-card-background";
import { WalletCardFace } from "./wallet-card-face";
import type { Rect } from "./wallet-details-overlay";

const CARD_RADIUS = 24;
const GAP = 8;
/** Pulls a turned card back into view, as shrinking it moved its edge away. */
const PEEK_SHIFT = 22;

type CarouselCardProps = {
  wallet: Wallet;
  index: number;
  width: number;
  offset: SharedValue<number>;
  onPress: (rect: () => Promise<Rect>) => void;
};

function CarouselCard({ wallet, index, width, offset, onPress }: CarouselCardProps) {
  const { colors } = useTheme();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const hidden = useHiddenAmounts((state) => state.hidden);
  const toggle = useHiddenAmounts((state) => state.toggle);
  const color = wallet.styleColor ?? colors.primary;
  const snap = width + GAP;

  // Cards beside the selected one shrink and turn away.
  const style = useAnimatedStyle(() => {
    const distance = offset.value / snap - index;

    return {
      transform: [
        // First, so it moves across the screen rather than along the turned card.
        {
          translateX: interpolate(distance, [-1, 0, 1], [-PEEK_SHIFT, 0, PEEK_SHIFT], Extrapolation.CLAMP),
        },
        { perspective: 700 },
        {
          rotateY: `${interpolate(distance, [-1, 0, 1], [-22, 0, 22], Extrapolation.CLAMP)}deg`,
        },
        { scale: interpolate(distance, [-1, 0, 1], [0.88, 1, 0.88], Extrapolation.CLAMP) },
      ],
    };
  });

  const measure = () =>
    new Promise<Rect>((resolve) => {
      ref.current?.measureInWindow((x, y, w, h) =>
        resolve({ x, y, width: w, height: h }),
      );
    });

  return (
    <Animated.View style={[{ width, height: WALLET_CARD_HEIGHT }, style]}>
      <Pressable
        ref={ref}
        onPress={() => onPress(measure)}
        accessibilityRole="button"
        accessibilityLabel={`${wallet.name} wallet`}
        style={{
          flex: 1,
          borderRadius: CARD_RADIUS,
          overflow: "hidden",
          backgroundColor: color,
        }}
      >
        <WalletCardBackground color={color} />
        <WalletCardFace
          name={wallet.name}
          typeLabel={WALLET_TYPE_LABELS[wallet.type]}
          color={color}
          icon={wallet.styleIcon}
          brand={isWalletBrandKey(wallet.styleBrand) ? wallet.styleBrand : null}
          hidden={hidden}
          onToggleHidden={toggle}
          {...getCardAmount(wallet)}
        />
      </Pressable>
    </Animated.View>
  );
}

type WalletCardCarouselProps = {
  wallets: Wallet[];
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  /** Called with the card's position in the window when the selected card is tapped. */
  onOpenWallet?: (wallet: Wallet, rect: Rect) => void;
};

/** The wallet cards side by side, snapping one to the middle. */
export function WalletCardCarousel({
  wallets,
  selectedIndex,
  onSelectedIndexChange,
  onOpenWallet,
}: WalletCardCarouselProps) {
  const { width: windowWidth } = useWindowDimensions();
  const width = getWalletCardWidth(windowWidth);
  const snap = width + GAP;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(selectedIndex * snap);
  // Set by a swipe or a tap, so that following the selection never changes it.
  const byUser = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      byUser.value = true;
    },
    onScroll: (event) => {
      offset.value = event.contentOffset.x;
    },
  });
  const lastIndex = wallets.length - 1;

  // Only once a card has come to rest: changing it mid-swipe would reload the
  // rows under the carousel and stutter the animation. -1 while moving.
  useAnimatedReaction(
    () => {
      const nearest = Math.min(Math.max(Math.round(offset.value / snap), 0), lastIndex);

      return Math.abs(offset.value - nearest * snap) < 2 ? nearest : -1;
    },
    (current, previous) => {
      if (byUser.value && previous !== null && current !== previous && current >= 0) {
        scheduleOnRN(onSelectedIndexChange, current);
      }
    },
  );

  // Follows a selection made elsewhere, such as a wallet that was just added.
  const jumpToSelected = () => {
    const x = selectedIndex * snap;
    if (Math.abs(offset.value - x) < 2) return;

    scheduleOnUI(() => {
      "worklet";
      byUser.value = false;
      scrollTo(scrollRef, x, 0, false);
    });
  };

  useEffect(jumpToSelected, [selectedIndex, snap]);

  function show(index: number) {
    scheduleOnUI(() => {
      "worklet";
      byUser.value = true;
      scrollTo(scrollRef, index * snap, 0, true);
    });
  }

  return (
    <Animated.ScrollView
      ref={scrollRef}
      horizontal
      onScroll={onScroll}
      // A new card is only there to scroll to once it has been laid out.
      onContentSizeChange={jumpToSelected}
      scrollEventThrottle={16}
      snapToInterval={snap}
      decelerationRate="fast"
      disableIntervalMomentum
      contentOffset={{ x: selectedIndex * snap, y: 0 }}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: GAP,
        paddingHorizontal: (windowWidth - width) / 2,
      }}
    >
      {wallets.map((wallet, index) => (
        <CarouselCard
          key={wallet.id}
          wallet={wallet}
          index={index}
          width={width}
          offset={offset}
          onPress={(measure) => {
            // A tap on a neighbour only brings it to the middle.
            if (index !== selectedIndex || !onOpenWallet) {
              show(index);
              return;
            }

            measure().then((rect) => onOpenWallet(wallet, rect));
          }}
        />
      ))}
    </Animated.ScrollView>
  );
}
