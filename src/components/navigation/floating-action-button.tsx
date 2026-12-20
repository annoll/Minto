import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useTheme } from "../../theme/theme-provider";

const ACTIONS = [
  { type: "expense", label: "Expense", icon: "arrow-up-circle-outline" },
  { type: "income", label: "Income", icon: "arrow-down-circle-outline" },
  { type: "transfer", label: "Transfer", icon: "swap-horizontal-outline" },
] as const;

export function FloatingActionButton() {
  const router = useRouter();
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);

  const toggleSheet = () => {
    const next = !isOpen;
    setIsOpen(next);
    progress.value = withSpring(next ? 1 : 0, {
      damping: 18,
      stiffness: 180,
      mass: 0.8,
    });
  };

  const closeSheet = () => {
    setIsOpen(false);
    progress.value = withSpring(0, {
      damping: 18,
      stiffness: 180,
    });
  };

  const morphStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 1], [56, 248]),
    height: interpolate(progress.value, [0, 1], [56, 204]),
    borderRadius: interpolate(progress.value, [0, 1], [28, 24]),
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [0, 45])}deg` },
    ],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        translateY: interpolate(
          progress.value,
          [0, 1],
          [14, 0],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: withTiming(progress.value, { duration: 180 }),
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
        style={[
          {
            position: "absolute",
            right: 0,
            bottom: 0,
            backgroundColor: colors.primary,
            overflow: "hidden",
            zIndex: 20,
          },
          morphStyle,
        ]}
      >
        {isOpen && (
          <Animated.View
            style={[
              {
                paddingHorizontal: 18,
                paddingTop: 18,
                flex: 1,
              },
              contentStyle,
            ]}
          >
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-on-primary">
                Quick add
              </Text>
              <Text className="text-xs text-on-primary opacity-70">
                Choose an action
              </Text>
            </View>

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
        )}

        <Pressable
          onPress={toggleSheet}
          accessibilityRole="button"
          accessibilityLabel={isOpen ? "Close quick actions" : "Add transaction"}
          className="absolute bottom-0 right-0 h-14 w-14 items-center justify-center"
        >
          <Animated.View style={iconStyle}>
            <Ionicons name="add" size={30} color={colors.onPrimary} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </>
  );
}
