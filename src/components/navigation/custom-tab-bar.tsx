import { View, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/theme-provider";
import { FloatingActionButton } from "./floating-action-button";

const TAB_ITEMS = [
  { name: "index", icon: "home-outline", activeIcon: "home" },
  { name: "wallets", icon: "wallet-outline", activeIcon: "wallet" },
  { name: "history", icon: "time-outline", activeIcon: "time" },
] as const;

export function CustomTabBar({
  state,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 20,
        right: 20,
        bottom: Math.max(insets.bottom + 16, 28),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <View
        className="h-[62px] flex-1 flex-row items-center justify-around rounded-full bg-surface px-2"
      >
        {TAB_ITEMS.map((item) => {
          const routeIndex = state.routes.findIndex(
            (route) => route.name === item.name,
          );

          if (routeIndex === -1) return null;

          const focused = state.index === routeIndex;

          return (
            <Pressable
              key={item.name}
              onPress={() => {
                const route = state.routes[routeIndex];
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });

                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.name}
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: focused
                  ? colors.primarySubtle
                  : "transparent",
              }}
            >
              <Ionicons
                name={focused ? item.activeIcon : item.icon}
                size={23}
                color={focused ? colors.primary : colors.textSecondary}
              />
            </Pressable>
          );
        })}
      </View>

      <View className="ml-3 h-[62px] w-[62px] items-center justify-center">
        <FloatingActionButton />
      </View>
    </View>
  );
}
