import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { View } from "react-native";
import { useTheme } from "../../theme/theme-provider";

export const TOP_FADE_HEIGHT = 16;

/**
 * Fades the top edge of a scroll area into the screen background, so rows
 * don't look cut off. Put it after the list in the same View, and give the
 * list `TOP_FADE_HEIGHT` of top padding so nothing is faded at rest.
 */
export function TopFade() {
  const { colors } = useTheme();

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, right: 0, left: 0, height: TOP_FADE_HEIGHT }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="top-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.background} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#top-fade)" />
      </Svg>
    </View>
  );
}
