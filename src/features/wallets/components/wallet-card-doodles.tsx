import { memo } from "react";
import Svg, { Circle, G, Path } from "react-native-svg";
import { getReadableTextColor } from "../utils/readable-text-color";

const WIDTH = 240;
const HEIGHT = 148;

/** A four-pointed star around (x, y). */
function sparkle(x: number, y: number, size: number) {
  return `M${x} ${y - size}Q${x} ${y} ${x + size} ${y}Q${x} ${y} ${x} ${y + size}Q${x} ${y} ${x - size} ${y}Q${x} ${y} ${x} ${y - size}Z`;
}

/**
 * Coins, sparkles and squiggles toward a card's bottom right, clear of the name
 * above and the amount at the bottom left. Always the same size, so a card that grows uncovers them rather than
 * stretching them.
 */
export const WalletCardDoodles = memo(function WalletCardDoodles({
  color,
}: {
  color: string;
}) {
  const ink = getReadableTextColor(color);

  return (
    <Svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      pointerEvents="none"
      style={{ position: "absolute", right: 0, bottom: 0 }}
    >
      <G opacity={0.22} stroke={ink} strokeWidth={2} strokeLinecap="round" fill="none">
        {/* A coin running off the corner, and a smaller one. */}
        <Circle cx={218} cy={132} r={44} />
        <Circle cx={218} cy={132} r={32} strokeDasharray="4 7" />
        <Circle cx={142} cy={112} r={13} />
        <Path d="M142 105v14" />

        <Path d="M20 76q10-12 20 0t20 0t20 0" />
        <Path d="M150 66c10-14 26-2 16 6s-20-8-4-16s26 4 36 0" />

        <Path d="M104 66l7 7M111 66l-7 7" />
        <Circle cx={98} cy={80} r={5} />
      </G>
      <G opacity={0.26} fill={ink}>
        <Path d={sparkle(196, 58, 10)} />
        <Path d={sparkle(128, 82, 6)} />
        <Path d={sparkle(62, 58, 4)} />
        <Circle cx={172} cy={130} r={3} />
        <Circle cx={222} cy={76} r={2.5} />
      </G>
    </Svg>
  );
});
