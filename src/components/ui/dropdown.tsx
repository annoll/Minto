import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, Modal, Pressable, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";

type DropdownProps = {
  /** Width of the menu. */
  width: number;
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
  const progress = useSharedValue(0);

  function open() {
    Keyboard.dismiss();
    anchorRef.current?.measureInWindow((x, y, triggerWidth, height) => {
      setAnchor({ x, y, width: triggerWidth, height });
      progress.value = withTiming(1, getTimingConfig("normal", "enter"));
    });
    setIsOpen(true);
  }

  function close() {
    progress.value = 0;
    setIsOpen(false);
  }

  const menuStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -8 }, { scale: 0.96 + progress.value * 0.04 }],
  }));

  const wanted = align === "right" ? anchor.x + anchor.width - width : anchor.x;
  const left = Math.max(12, Math.min(wanted, window.width - width - 12));
  const top = anchor.y + anchor.height + 8;

  return (
    <>
      {/* Kept as a real view, so there is something to measure. */}
      <View ref={anchorRef} collapsable={false}>
        {trigger(open, isOpen)}
      </View>

      <Modal visible={isOpen} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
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
              top,
              left,
              width,
              maxHeight: window.height - top - 24,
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
