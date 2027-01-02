import { useState } from "react";
import { Pressable } from "react-native";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useRouter } from "expo-router";
// One file per icon, so the rest of the library stays out of the bundle.
import BanknoteArrowDown from "lucide-react-native/icons/banknote-arrow-down";
import BanknoteArrowUp from "lucide-react-native/icons/banknote-arrow-up";
import ChevronsRightLeftOffset from "lucide-react-native/icons/chevrons-right-left-offset";
import { useTheme } from "../../theme/theme-provider";

const ACTIONS = [
  { type: "expense", label: "Expense", Icon: BanknoteArrowUp },
  { type: "income", label: "Income", Icon: BanknoteArrowDown },
  { type: "transfer", label: "Transfer", Icon: ChevronsRightLeftOffset },
] as const;

// Matches the 62px height of the tab bar so the button is centered on it.
const FAB_SIZE = 62;
// Narrower than it is tall: three rows of 64, 8 around them and a 1px border.
const SHEET_WIDTH = 164;
const SHEET_HEIGHT = 210;
const SHEET_RADIUS = 24;
// Tab bar height (62) + gap (12): the open sheet sits above the tab bar.
const SHEET_RISE = 74;

const OPEN_ANIMATION = {
  duration: 280,
  easing: Easing.bezier(0.22, 1, 0.36, 1),
};
const CLOSE_ANIMATION = {
  duration: 220,
  easing: Easing.bezier(0.4, 0, 0.2, 1),
};

export function FloatingActionButton() {
  const router = useRouter();
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);

  const toggleSheet = () => {
    const next = !isOpen;
    setIsOpen(next);
    progress.value = withTiming(
      next ? 1 : 0,
      next ? OPEN_ANIMATION : CLOSE_ANIMATION,
    );
  };

  const closeSheet = () => {
    setIsOpen(false);
    progress.value = withTiming(0, CLOSE_ANIMATION);
  };

  const sheetStyle = useAnimatedStyle(() => ({
    // Invisible when closed, so no pale edge shows around the button.
    opacity: interpolate(progress.value, [0, 0.15], [0, 1], Extrapolation.CLAMP),
    width: interpolate(
      progress.value,
      [0, 1],
      [FAB_SIZE, SHEET_WIDTH],
      Extrapolation.CLAMP,
    ),
    height: interpolate(
      progress.value,
      [0, 1],
      [FAB_SIZE, SHEET_HEIGHT],
      Extrapolation.CLAMP,
    ),
    bottom: interpolate(
      progress.value,
      [0, 1],
      [0, SHEET_RISE],
      Extrapolation.CLAMP,
    ),
    borderRadius: interpolate(
      progress.value,
      [0, 1],
      [FAB_SIZE / 2, SHEET_RADIUS],
      Extrapolation.CLAMP,
    ),
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(
          progress.value,
          [0, 1],
          [0, 45],
          Extrapolation.CLAMP,
        )}deg`,
      },
    ],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0.3, 1],
      [0, 1],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        translateY: interpolate(
          progress.value,
          [0.3, 1],
          [8, 0],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const selectAction = (type: "expense" | "income" | "transfer") => {
    closeSheet();
    router.push({
      pathname: "/transactions/create",
      params: { type },
    });
  };

  return (
    <>
      <Animated.View
        pointerEvents={isOpen ? "auto" : "none"}
        style={[
          {
            position: "absolute",
            left: -500,
            right: -500,
            top: -1000,
            bottom: -100,
            backgroundColor: "rgba(0,0,0,0.28)",
          },
          overlayStyle,
        ]}
      >
        <Pressable
          accessibilityLabel="Close quick actions"
          onPress={closeSheet}
          style={{ flex: 1 }}
        />
      </Animated.View>

      <Animated.View
        pointerEvents={isOpen ? "auto" : "none"}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
        style={[
          {
            position: "absolute",
            right: 0,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            // Not `elevation`, which would draw the sheet over the button.
            boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.16)",
            overflow: "hidden",
            zIndex: 20,
          },
          sheetStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              width: SHEET_WIDTH - 2,
              padding: 8,
            },
            contentStyle,
          ]}
        >
          {ACTIONS.map(({ type, label, Icon }) => (
            <Pressable
              key={type}
              onPress={() => selectAction(type)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 rounded-2xl px-3 active:bg-surface-secondary"
              style={{ height: 64 }}
            >
              <Icon size={24} color={colors.primaryText} />
              <Text className="text-sm font-semibold text-text-primary">{label}</Text>
            </Pressable>
          ))}
        </Animated.View>
      </Animated.View>

      <PressableScale
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)?.catch(() => {});
          toggleSheet();
        }}
        scaleTo={0.92}
        accessibilityRole="button"
        accessibilityLabel={isOpen ? "Close quick actions" : "Add transaction"}
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          width: FAB_SIZE,
          height: FAB_SIZE,
          borderRadius: FAB_SIZE / 2,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          // A soft glow in the accent color.
          boxShadow: `0px 6px 18px ${colors.primary}73`,
          zIndex: 30,
        }}
      >
        <Svg width={FAB_SIZE} height={FAB_SIZE} style={{ position: "absolute" }}>
          <Defs>
            <LinearGradient id="fab" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0.2" stopColor={colors.primary} />
              <Stop offset="1" stopColor={colors.primaryGradientEnd} />
            </LinearGradient>
          </Defs>
          <Circle cx={FAB_SIZE / 2} cy={FAB_SIZE / 2} r={FAB_SIZE / 2} fill="url(#fab)" />
        </Svg>
        <Animated.View style={iconStyle}>
          <Ionicons name="add" size={30} color={colors.onPrimary} />
        </Animated.View>
      </PressableScale>
    </>
  );
}
