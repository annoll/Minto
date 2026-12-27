import { useMemo } from "react";
import LottieView from "lottie-react-native";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { dressMascot, type MascotOutfit } from "./dress-mascot";

const ANIMATIONS = {
  idle: require("../../../assets/lottie/minto-idle.json"),
  excited: require("../../../assets/lottie/minto-excited.json"),
  celebrate: require("../../../assets/lottie/minto-celebrate.json"),
  sad: require("../../../assets/lottie/minto-sad.json"),
};

export type MascotMood = keyof typeof ANIMATIONS;

type MascotProps = {
  size: number;
  mood?: MascotMood;
  /** Worn on top of each other, the first one topmost. */
  outfits?: readonly MascotOutfit[];
  /** Holds the first frame, for small pictures. */
  still?: boolean;
};

const NO_OUTFITS: readonly MascotOutfit[] = [];

/** Minto, the mascot. It is decoration, so screen readers skip it. */
export function Mascot({
  size,
  mood = "idle",
  outfits = NO_OUTFITS,
  still = false,
}: MascotProps) {
  const reduceMotion = useReducedMotion();
  const worn = outfits.map((outfit) => outfit.id).join();
  // `worn` stands for `outfits`, which may be a new array on every render.
  const source = useMemo(
    () => (worn ? dressMascot(ANIMATIONS[mood], outfits) : ANIMATIONS[mood]),
    [mood, worn],
  );

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <LottieView
        // A new view for each mood and outfit, so it starts from the beginning.
        key={`${mood} ${worn}`}
        source={source}
        autoPlay={!still && !reduceMotion}
        loop={!still}
        style={{ width: size, height: size }}
      />
    </View>
  );
}
