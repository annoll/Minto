import LottieView from "lottie-react-native";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

/** Minto, the mascot, idling. It is decoration, so screen readers skip it. */
export function Mascot({ size }: { size: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <LottieView
        source={require("../../../assets/lottie/minto-idle.json")}
        autoPlay={!reduceMotion}
        loop
        style={{ width: size, height: size }}
      />
    </View>
  );
}
