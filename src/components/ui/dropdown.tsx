import { useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from "react";
import { Keyboard, Modal, Pressable, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";
import { Text } from "./text";

/** With less room than this under the button, the menu opens above it. */
const ROOM_NEEDED = 260;
const MAX_HEIGHT = 340;

type DropdownProps = {
  /** Width of the menu. As wide as the button without it. */
  width?: number;
  /** Which edge of the trigger the menu lines up with. */
  align?: "left" | "right";
  /** The button that opens the menu. Call `open` from its `onPress`. */
  trigger: (open: () => void, isOpen: boolean) => ReactNode;
  /** The menu's content. Call `close` once something is picked. */
  children: (close: () => void) => ReactNode;
};

/** A small menu that opens right under its button, like the add button's menu. */
export function Dropdown({ width, align = "left", trigger, children }: DropdownProps) {
  const { colors } = useTheme();
  const window = useWindowDimensions();
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });
  // The height of the menu's own window, which is what it is placed in.
  const [rootHeight, setRootHeight] = useState(0);
  const progress = useSharedValue(0);

  function measure() {
    anchorRef.current?.measureInWindow((x, y, triggerWidth, height) => {
      setAnchor({ x, y, width: triggerWidth, height });
      progress.value = withTiming(1, getTimingConfig("normal", "enter"));
    });
    setIsOpen(true);
  }

  function open() {
    if (!Keyboard.isVisible?.()) {
      measure();
      return;
    }

    // The screen moves back once the keyboard is gone, so measure after it.
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      hidden.remove();
      requestAnimationFrame(measure);
    });
    Keyboard.dismiss();
  }

  function close() {
    progress.value = 0;
    setIsOpen(false);
  }

  const screen = rootHeight || window.height;
  const below = screen - (anchor.y + anchor.height) - 32;
  const opensUp = below < ROOM_NEEDED && anchor.y > below;
  const menuWidth = width ?? anchor.width;
  const wanted = align === "right" ? anchor.x + anchor.width - menuWidth : anchor.x;
  const left = Math.max(12, Math.min(wanted, window.width - menuWidth - 12));
  const maxHeight = Math.min(MAX_HEIGHT, opensUp ? anchor.y - 48 : below);

  const menuStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * (opensUp ? 8 : -8) },
      { scale: 0.96 + progress.value * 0.04 },
    ],
  }));

  return (
    <>
      {/* Kept as a real view, so there is something to measure. */}
      <View ref={anchorRef} collapsable={false}>
        {trigger(open, isOpen)}
      </View>

      <Modal visible={isOpen} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
        <View
          pointerEvents="none"
          onLayout={(event) => setRootHeight(event.nativeEvent.layout.height)}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              position: "absolute",
              ...(opensUp
                ? { bottom: screen - anchor.y + 8 }
                : { top: anchor.y + anchor.height + 8 }),
              left,
              width: menuWidth,
              maxHeight,
              padding: 8,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.16)",
              overflow: "hidden",
            },
            menuStyle,
          ]}
        >
          {children(close)}
        </Animated.View>
      </Modal>
    </>
  );
}

type DropdownOptionProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** An Ionicons name, shown before the label. */
  icon?: ComponentProps<typeof Ionicons>["name"];
};

/** One row of a dropdown menu. */
export function DropdownOption({ label, selected, onPress, icon }: DropdownOptionProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className="min-h-12 flex-row items-center gap-3 rounded-2xl px-3 py-2 active:bg-surface-secondary"
    >
      {icon ? (
        <Ionicons name={icon} size={20} color={selected ? colors.primaryText : colors.textSecondary} />
      ) : null}
      <Text className="flex-1 text-sm font-semibold text-text-primary">{label}</Text>
      {selected ? <Ionicons name="checkmark" size={18} color={colors.primaryText} /> : null}
    </Pressable>
  );
}
