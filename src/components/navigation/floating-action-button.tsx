import { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useTheme } from "../../theme/theme-provider";

const ACTIONS = [
  { type: "expense", label: "Expense", icon: "arrow-up-circle-outline" },
  { type: "income", label: "Income", icon: "arrow-down-circle-outline" },
  { type: "transfer", label: "Transfer", icon: "swap-horizontal-outline" },
] as const;

// Matches the 62px height of the tab bar so the button is centered on it.
const FAB_SIZE = 62;
const SHEET_WIDTH = 248;
const SHEET_HEIGHT = 186;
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
      pathname: "/add",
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
            backgroundColor: colors.primary,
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
              width: SHEET_WIDTH,
              paddingHorizontal: 16,
              paddingTop: 16,
            },
            contentStyle,
          ]}
        >
          {ACTIONS.map((action) => (
            <Pressable
              key={action.type}
              onPress={() => selectAction(action.type)}
              accessibilityRole="button"
              className="mb-2 flex-row items-center rounded-2xl bg-white/15 px-3 py-3"
            >
              <Ionicons
                name={action.icon}
                size={22}
                color={colors.onPrimary}
              />
              <Text className="ml-3 text-sm font-semibold text-on-primary">
                {action.label}
              </Text>
              <View className="flex-1" />
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.onPrimary}
              />
            </Pressable>
          ))}
        </Animated.View>
      </Animated.View>

      <Pressable
        onPress={toggleSheet}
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
          zIndex: 30,
        }}
      >
        <Animated.View style={iconStyle}>
          <Ionicons name="add" size={30} color={colors.onPrimary} />
        </Animated.View>
      </Pressable>
    </>
  );
}
