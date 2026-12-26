import LottieView from "lottie-react-native";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

const ANIMATIONS = {
  idle: require("../../../assets/lottie/minto-idle.json"),
  excited: require("../../../assets/lottie/minto-excited.json"),
  celebrate: require("../../../assets/lottie/minto-celebrate.json"),
  sad: require("../../../assets/lottie/minto-sad.json"),
};

export type MascotMood = keyof typeof ANIMATIONS;

/** Minto, the mascot. It is decoration, so screen readers skip it. */
export function Mascot({ size, mood = "idle" }: { size: number; mood?: MascotMood }) {
  const reduceMotion = useReducedMotion();

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <LottieView
        // A new view for each mood, so its animation starts from the beginning.
        key={mood}
        source={ANIMATIONS[mood]}
        autoPlay={!reduceMotion}
        loop
        style={{ width: size, height: size }}
      />
    </View>
  );
}
