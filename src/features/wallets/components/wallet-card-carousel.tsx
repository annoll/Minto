import { useRef, type ComponentRef } from "react";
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
import { WalletCardBackground } from "./wallet-card-background";
import { WalletCardFace } from "./wallet-card-face";
import type { Rect } from "./wallet-details-overlay";

export const WALLET_CARD_HEIGHT = 196;
const CARD_RADIUS = 24;
const GAP = 8;
/** Pulls a turned card back into view, as shrinking it moved its edge away. */
const PEEK_SHIFT = 22;

/** The selected card's width: the rest of the screen shows its neighbours. */
export function getWalletCardWidth(windowWidth: number) {
  return Math.round(windowWidth * 0.7);
}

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
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.x;
  });
  const lastIndex = wallets.length - 1;

  useAnimatedReaction(
    () => Math.min(Math.max(Math.round(offset.value / snap), 0), lastIndex),
    (current, previous) => {
      if (previous !== null && current !== previous) {
        scheduleOnRN(onSelectedIndexChange, current);
      }
    },
  );

  function show(index: number) {
    scheduleOnUI(() => {
      "worklet";
      scrollTo(scrollRef, index * snap, 0, true);
    });
  }

  return (
    <Animated.ScrollView
      ref={scrollRef}
      horizontal
      onScroll={onScroll}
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
