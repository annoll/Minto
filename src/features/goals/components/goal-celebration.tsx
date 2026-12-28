import { Modal, View } from "react-native";
import LottieView from "lottie-react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { Mascot } from "@/components/ui/mascot";
import { Text } from "@/components/ui/text";
import { useWornOutfits } from "@/features/mascot/outfit-store";
import { formatCurrency } from "@/lib/utils/format-currency";
import { useTheme } from "@/theme/theme-provider";

type GoalCelebrationProps = {
  visible: boolean;
  name: string;
  /** Integer centavos. */
  saved: number;
  onClose: () => void;
};

/** Minto and confetti, filling the screen when a goal is reached. */
export function GoalCelebration({ visible, name, saved, onClose }: GoalCelebrationProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const outfits = useWornOutfits();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        accessibilityViewIsModal
        className="flex-1 px-5"
        style={{
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + 12,
        }}
      >
        <View className="flex-1 items-center justify-center gap-2">
          <Mascot size={260} mood="celebrate" outfits={outfits} />
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            className="text-3xl font-bold text-text-primary"
          >
            Goal reached!
          </Text>
          <Text className="text-center text-base text-text-secondary">
            {name} · {formatCurrency(saved)} saved
          </Text>
        </View>

        <Button title="Yay!" size="lg" pill onPress={onClose} />

        {reduceMotion ? null : (
          <View
            pointerEvents="none"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          >
            <LottieView
              source={require("../../../../assets/lottie/confetti/minto-confetti.json")}
              autoPlay
              loop={false}
              resizeMode="cover"
              style={{ flex: 1 }}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}
