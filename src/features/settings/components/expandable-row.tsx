import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { getTimingConfig } from "@/theme/reanimated-motion";
import { useTheme } from "@/theme/theme-provider";
import { SettingsRow } from "./settings-row";

type ExpandableRowProps = {
  label: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  /** Shown under the row while it is open. */
  children: ReactNode;
};

/** A settings row that opens a panel under itself. */
export function ExpandableRow({ label, description, icon, children }: ExpandableRowProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  // The panel is only built once asked for, then kept so it can close smoothly.
  const [wasOpened, setWasOpened] = useState(false);

  const open = useSharedValue(0);
  const height = useSharedValue(0);
  const panelStyle = useAnimatedStyle(() => ({
    height: open.value * height.value,
    opacity: open.value,
  }));
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${open.value * 180}deg` }],
  }));

  useEffect(() => {
    open.value = withTiming(isOpen ? 1 : 0, getTimingConfig("moderate", "standard"));
  }, [isOpen, open]);

  return (
    <View>
      <SettingsRow
        label={label}
        description={description}
        icon={icon}
        expanded={isOpen}
        onPress={() => {
          setIsOpen(!isOpen);
          setWasOpened(true);
        }}
        accessory={
          <Animated.View style={chevronStyle}>
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
          </Animated.View>
        }
      />

      <Animated.View
        style={[{ overflow: "hidden" }, panelStyle]}
        pointerEvents={isOpen ? "auto" : "none"}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
      >
        {/* Out of the flow, so it keeps its own height while the panel grows. */}
        <View
          style={{ position: "absolute", top: 0, left: 0, right: 0 }}
          onLayout={(event) => {
            const next = event.nativeEvent.layout.height;

            // The first size is taken as is; later changes glide.
            height.value = height.value
              ? withTiming(next, getTimingConfig("moderate", "standard"))
              : next;
          }}
        >
          {wasOpened ? <View className="pb-3">{children}</View> : null}
        </View>
      </Animated.View>
    </View>
  );
}
