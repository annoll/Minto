import { useId } from "react";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { mixColors } from "../utils/card-gradient";
import { getReadableTextColor } from "../utils/readable-text-color";

/**
 * A soft gradient made from the wallet's color, stretched over its parent.
 * Behind white text it only gets darker toward the bottom; behind dark text it
 * only gets lighter, so the words stay readable.
 */
export function WalletCardBackground({ color }: { color: string }) {
  // Unique, so one card never picks up another's gradient.
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const isLight = getReadableTextColor(color) !== "#FFFFFF";
  const glow = mixColors(color, "#FFFFFF", 0.45);
  const end = mixColors(color, isLight ? "#FFFFFF" : "#000000", 0.35);

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ position: "absolute" }}
    >
      <Defs>
        <LinearGradient id={`base${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={end} />
        </LinearGradient>
        <RadialGradient id={`glow${id}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={glow} stopOpacity="0.75" />
          <Stop offset="1" stopColor={glow} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#base${id})`} />
      <Circle cx="88" cy="8" r="55" fill={`url(#glow${id})`} />
      <Circle cx="55" cy="55" r="30" fill={`url(#glow${id})`} opacity="0.4" />
    </Svg>
  );
}
