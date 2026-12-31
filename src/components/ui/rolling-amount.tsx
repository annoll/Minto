import { useEffect, useState } from "react";
import { View, type TextStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { formatCurrency, splitCentavos } from "../../lib/utils";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { duration } from "../../theme/tokens";
import { Text } from "./text";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
/** The centavos are this much smaller than the pesos. */
const CENTS_SCALE = 0.55;

/** How wide 0 to 9 are in Rubik Bold, as a share of the font size. */
const DIGIT_WIDTHS = [0.68, 0.5, 0.65, 0.66, 0.68, 0.65, 0.65, 0.57, 0.68, 0.64];
/** Pulls large digits a little closer. */
const TRACKING = 0.015;

/** How wide a character is, as a share of the font size. */
function widthOf(char: string) {
  if (char === "," || char === ".") return 0.29;
  if (char === "-") return 0.48;
  return DIGIT_WIDTHS[Number(char)] ?? 0.69;
}

/** The largest size, up to `max`, at which the whole amount fits in `width`. */
function fitSize(width: number, pesos: string, cents: string, max: number) {
  const units = (text: string) =>
    [...text].reduce((total, char) => total + widthOf(char), 0);

  return Math.min(max, Math.floor(width / (units(pesos) + units(cents) * CENTS_SCALE)));
}

type GlyphProps = {
  char: string;
  height: number;
  /** The font size. */
  size: number;
  style: TextStyle;
  className: string;
};

/** A column of 0 to 9 that slides to show one of them. */
function RollingDigit({ char, height, size, style, className }: GlyphProps) {
  const position = useSharedValue(0);
  const digit = Number(char);
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.value * height }],
  }));

  useEffect(() => {
    // Waits a moment, so a screen that is still closing doesn't hide the roll.
    position.value = withDelay(
      duration.moderate,
      withTiming(digit, getTimingConfig("slow", "enter")),
    );
  }, [digit, position]);

  return (
    // As wide as the digit shown. A column of all ten would be as wide as the
    // widest, leaving gaps around a 1.
    <View
      style={{
        width: (widthOf(char) - TRACKING) * size,
        height,
        overflow: "hidden",
        alignItems: "center",
      }}
    >
      <Animated.View style={[{ width: size }, slide]}>
        {DIGITS.map((item) => (
          <Text
            key={item}
            allowFontScaling={false}
            className={className}
            style={[style, { height, textAlign: "center" }]}
          >
            {item}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

function Glyph(props: GlyphProps) {
  if (DIGITS.includes(props.char)) return <RollingDigit {...props} />;

  return (
    <Text allowFontScaling={false} className={props.className} style={props.style}>
      {props.char}
    </Text>
  );
}

const JUSTIFY = { left: "justify-start", center: "justify-center", right: "justify-end" };

type RollingAmountProps = {
  /** Integer centavos. */
  value: number;
  /** The largest font size. It shrinks to fit a long amount. */
  maxSize: number;
  /** Which side of its space it sits on. */
  align?: "left" | "center" | "right";
};

/**
 * A large money amount whose digits roll to their new value. It takes the
 * width of its parent and sits at the right of it, unless `align` says otherwise.
 */
export function RollingAmount({ value, maxSize, align = "right" }: RollingAmountProps) {
  const [width, setWidth] = useState(0);
  const { sign, whole, cents } = splitCentavos(value);
  const pesos = `${sign}₱${whole}`;
  const size = fitSize(width, pesos, `.${cents}`, maxSize);
  const centsSize = Math.round(size * CENTS_SCALE);
  const height = Math.round(size * 1.25);
  const centsHeight = Math.round(centsSize * 1.25);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={formatCurrency(value)}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      // Keeps the space while the width is being measured.
      style={{ alignSelf: "stretch", minHeight: Math.round(maxSize * 1.25) }}
      className={`flex-row items-center ${JUSTIFY[align]}`}
    >
      {width > 0 ? (
        <View
          className="flex-row items-end"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {[...pesos].map((char, index) => (
            <Glyph
              // Counted from the right, so the ones digit stays the ones digit
              // when the amount grows.
              key={pesos.length - index}
              char={char}
              height={height}
              size={size}
              className="text-text-primary"
              style={{ fontSize: size, lineHeight: height, fontWeight: "700" }}
            />
          ))}

          {/* Raised so it sits on the same baseline as the pesos. */}
          <View
            className="flex-row"
            style={{ marginBottom: Math.round((height - centsHeight) * 0.3) }}
          >
            {[".", ...cents].map((char, index) => (
              <Glyph
                key={index}
                char={char}
                height={centsHeight}
                size={centsSize}
                className="text-text-secondary"
                style={{ fontSize: centsSize, lineHeight: centsHeight, fontWeight: "700" }}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
