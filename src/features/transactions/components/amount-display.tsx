import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Text } from "@/components/ui/text";
import { formatTypedAmount } from "@/lib/utils/keypad-input";
import { getTimingConfig } from "@/theme/reanimated-motion";

/** The amount being typed on the keypad, large, with a blinking cursor. */
export function AmountDisplay({ value }: { value: string }) {
  const opacity = useSharedValue(1);
  const cursorStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const text = formatTypedAmount(value);
  const tone = value ? "text-text-primary" : "text-text-tertiary";

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0, getTimingConfig("slow")), -1, true);
  }, [opacity]);

  return (
    <View
      accessible
      accessibilityLabel={`Amount: ₱${text}`}
      accessibilityLiveRegion="polite"
      className="flex-row items-center justify-center gap-1.5 px-5"
    >
      <Text className={`text-3xl font-semibold ${tone}`}>₱</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className={`shrink font-bold ${tone}`}
        style={{ fontSize: 60, lineHeight: 72 }}
      >
        {text}
      </Text>
      <Animated.View style={cursorStyle} className="h-9 w-[3px] rounded-full bg-primary" />
    </View>
  );
}
