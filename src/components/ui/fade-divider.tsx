import { useId } from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "../../theme/theme-provider";

/** A line that fades out toward both ends. */
export function FadeDivider() {
  const { colors } = useTheme();
  const fadeId = useId();

  return (
    <Svg width="100%" height={1}>
      <Defs>
        <LinearGradient id={fadeId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.borderStrong} stopOpacity="0" />
          <Stop offset="0.5" stopColor={colors.borderStrong} stopOpacity="1" />
          <Stop offset="1" stopColor={colors.borderStrong} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height={1} fill={`url(#${fadeId})`} />
    </Svg>
  );
}
