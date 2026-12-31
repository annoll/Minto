import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

/**
 * A soft shadow on the floor under the middle card. Drawn once, as Android's
 * own elevation leaves artifacts on turning cards.
 */
export function WalletCardShadow({ width }: { width: number }) {
  return (
    <Svg width={width} height={22} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="cardShadow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#000000" stopOpacity="0.2" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx="50" cy="50" rx="50" ry="50" fill="url(#cardShadow)" />
    </Svg>
  );
}
