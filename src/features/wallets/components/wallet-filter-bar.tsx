import { useState } from "react";
import { ScrollView, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { FilterChip } from "@/components/ui/filter-chip";
import type {
  WalletFilter,
  WalletFilterOption,
} from "@/features/wallets/utils/wallet-filter";
import { useTheme } from "@/theme/theme-provider";

const HEIGHT = 30;
const FADE_WIDTH = 28;

/** Fades the chips into the screen background, to show there are more. */
function EdgeFade({ side }: { side: "left" | "right" }) {
  const { colors } = useTheme();
  const id = `wallet-filter-fade-${side}`;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        width: FADE_WIDTH,
        ...(side === "left" ? { left: 0 } : { right: 0 }),
      }}
    >
      <Svg width={FADE_WIDTH} height={HEIGHT}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop
              offset="0"
              stopColor={colors.background}
              stopOpacity={side === "left" ? 1 : 0}
            />
            <Stop
              offset="1"
              stopColor={colors.background}
              stopOpacity={side === "left" ? 0 : 1}
            />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={FADE_WIDTH} height={HEIGHT} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

type WalletFilterBarProps = {
  options: readonly WalletFilterOption[];
  value: WalletFilter;
  onChange: (value: WalletFilter) => void;
};

/** A swipeable row of small chips. An edge fades when more chips are past it. */
export function WalletFilterBar({ options, value, onChange }: WalletFilterBarProps) {
  const [offset, setOffset] = useState(0);
  const [viewWidth, setViewWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  const hasMoreLeft = offset > 1;
  const hasMoreRight = offset + viewWidth < contentWidth - 1;

  return (
    <View style={{ height: HEIGHT }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
        scrollEventThrottle={32}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.x)}
        onLayout={(event) => setViewWidth(event.nativeEvent.layout.width)}
        onContentSizeChange={(width) => setContentWidth(width)}
      >
        {options.map((option) => (
          <FilterChip
            key={option.value}
            size="sm"
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </ScrollView>

      {hasMoreLeft ? <EdgeFade side="left" /> : null}
      {hasMoreRight ? <EdgeFade side="right" /> : null}
    </View>
  );
}
