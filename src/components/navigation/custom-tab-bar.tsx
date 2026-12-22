import { useEffect, useRef, useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fontFamily, palette } from "../../theme";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";
import { FloatingActionButton } from "./floating-action-button";
import { useTabBarStore } from "./tab-bar-store";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const TAB_ITEMS: readonly {
  name: string;
  label: string;
  icon: IconName;
  activeIcon: IconName;
}[] = [
  { name: "index", label: "Home", icon: "home-outline", activeIcon: "home" },
  {
    name: "wallets",
    label: "Wallets",
    icon: "wallet-outline",
    activeIcon: "wallet",
  },
  {
    name: "history",
    label: "History",
    icon: "time-outline",
    activeIcon: "time",
  },
];

const PILL_HEIGHT = 50;
const ICON_SIZE = 22;

type TabItemProps = {
  label: string;
  icon: IconName;
  activeIcon: IconName;
  focused: boolean;
  activeColor: string;
  inactiveColor: string;
  onPress: () => void;
};

function TabItem({
  label,
  icon,
  activeIcon,
  focused,
  activeColor,
  inactiveColor,
  onPress,
}: TabItemProps) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focused, progress]);

  const outlineStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));

  const filledStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      progress.value,
      [0, 1],
      [inactiveColor, activeColor],
    ),
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={{
        flex: 1,
        height: PILL_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={{ width: ICON_SIZE, height: ICON_SIZE }}>
        <Animated.View style={[{ position: "absolute" }, outlineStyle]}>
          <Ionicons name={icon} size={ICON_SIZE} color={inactiveColor} />
        </Animated.View>
        <Animated.View style={[{ position: "absolute" }, filledStyle]}>
          <Ionicons name={activeIcon} size={ICON_SIZE} color={activeColor} />
        </Animated.View>
      </View>
      <Animated.Text
        numberOfLines={1}
        style={[
          {
            marginTop: 3,
            fontSize: 11,
            lineHeight: 13,
            fontFamily: fontFamily.semibold,
            fontWeight: "normal",
          },
          labelStyle,
        ]}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

export function CustomTabBar({
  state,
  emitter,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useTheme();

  const [rowWidth, setRowWidth] = useState(0);
  const pillX = useSharedValue(0);
  const hasPlacedPill = useRef(false);

  const visibleItems = TAB_ITEMS.map((item) => ({
    item,
    routeIndex: state.routes.findIndex((route) => route.name === item.name),
  })).filter((entry) => entry.routeIndex !== -1);

  const activeIndex = visibleItems.findIndex(
    (entry) => entry.routeIndex === state.index,
  );
  const tabWidth = visibleItems.length > 0 ? rowWidth / visibleItems.length : 0;

  useEffect(() => {
    if (tabWidth === 0 || activeIndex === -1) return;

    const target = activeIndex * tabWidth;

    if (!hasPlacedPill.current) {
      pillX.value = target;
      hasPlacedPill.current = true;
      return;
    }

    pillX.value = withSpring(target, {
      damping: 24,
      stiffness: 260,
      mass: 0.9,
    });
  }, [activeIndex, tabWidth, pillX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  // Slides down and fades out while a full-screen overlay is open.
  const hidden = useTabBarStore((store) => store.hidden);
  const hiddenProgress = useSharedValue(0);

  useEffect(() => {
    hiddenProgress.value = withTiming(hidden ? 1 : 0, getTimingConfig("normal", "standard"));
  }, [hidden, hiddenProgress]);

  const visibilityStyle = useAnimatedStyle(() => ({
    opacity: 1 - hiddenProgress.value,
    transform: [{ translateY: hiddenProgress.value * 96 }],
  }));

  // Light mode uses green 700 so the small label passes AA contrast on the
  // pale pill; dark mode already passes with the theme's primary.
  const activeColor = mode === "dark" ? colors.primary : palette.green[700];
  const inactiveColor = colors.textSecondary;

  return (
    <Animated.View
      pointerEvents={hidden ? "none" : "box-none"}
      style={[
        {
          position: "absolute",
          left: 20,
          right: 20,
          bottom: Math.max(insets.bottom + 16, 28),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        visibilityStyle,
      ]}
    >
      <View
        className="h-[62px] flex-1 rounded-full bg-surface"
        style={{ padding: 6 }}
      >
        <View
          style={{ flex: 1, flexDirection: "row" }}
          onLayout={(event: LayoutChangeEvent) =>
            setRowWidth(event.nativeEvent.layout.width)
          }
        >
          {tabWidth > 0 && activeIndex !== -1 && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: tabWidth,
                  height: PILL_HEIGHT,
                  borderRadius: PILL_HEIGHT / 2,
                  backgroundColor: colors.primarySubtle,
                },
                pillStyle,
              ]}
            />
          )}

          {visibleItems.map(({ item, routeIndex }) => {
            const focused = state.index === routeIndex;

            return (
              <TabItem
                key={item.name}
                label={item.label}
                icon={item.icon}
                activeIcon={item.activeIcon}
                focused={focused}
                activeColor={activeColor}
                inactiveColor={inactiveColor}
                onPress={() => {
                  const route = state.routes[routeIndex];
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });

                  if (!focused && !event.defaultPrevented) {
                    navigateToTab(route.key);
                  }
                }}
              />
            );
          })}
        </View>
      </View>

      <View className="ml-3 h-[62px] w-[62px] items-center justify-center">
        <FloatingActionButton />
      </View>
    </Animated.View>
  );
}
