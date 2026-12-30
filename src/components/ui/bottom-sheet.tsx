import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useFadeStyle } from "../../theme/reanimated-animations";
import { getTimingConfig } from "../../theme/reanimated-motion";
import { useTheme } from "../../theme/theme-provider";

/** Dragging down past this share of the sheet's height closes it. */
const DISMISS_DISTANCE = 0.3;
/** So does a quick flick, in pixels per millisecond. */
const DISMISS_VELOCITY = 0.8;

/**
 * How much of the sheet's window the keyboard covers. Measured from the
 * window's height, so it's 0 if the system already resized the window and the
 * sheet is never lifted twice.
 */
function useKeyboardOverlap(windowBottom: number) {
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);

  useEffect(() => {
    // Android only reports the keyboard once it has finished moving.
    const isIos = Platform.OS === "ios";
    const shown = Keyboard.addListener(
      isIos ? "keyboardWillShow" : "keyboardDidShow",
      (event) => setKeyboardTop(event.endCoordinates.screenY),
    );
    const hidden = Keyboard.addListener(
      isIos ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardTop(null),
    );

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  if (keyboardTop === null || windowBottom === 0) return 0;

  return Math.max(windowBottom - keyboardTop, 0);
}

type BottomSheetProps = {
  visible: boolean;
  /**
   * Called on a backdrop tap, a drag down or the Android back button.
   * Set `visible` to false here.
   */
  onClose: () => void;
  children: ReactNode;
  /** For content that can be taller than the screen, such as charts. */
  scrollable?: boolean;
};

/**
 * A panel that slides up over a dimmed screen. It is as tall as its content,
 * up to the top safe area or, while typing, the space above the keyboard,
 * where it scrolls if it has to. Only the handle at the top can be dragged, so
 * scrolling inside the sheet never closes it by accident.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  scrollable = false,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  // Stays true until the closing animation has finished.
  const [mounted, setMounted] = useState(visible);
  const [rootHeight, setRootHeight] = useState(0);
  const keyboardOverlap = useKeyboardOverlap(rootHeight);
  const isTyping = keyboardOverlap > 0;

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const height = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  function open() {
    drag.value = withTiming(0, getTimingConfig("fast"));
    progress.value = withTiming(1, getTimingConfig("moderate", "enter"));
  }

  function finishClosing() {
    height.value = 0;
    drag.value = 0;
    setMounted(false);
  }

  useEffect(() => {
    if (!mounted) return;

    if (!visible) {
      progress.value = withTiming(0, getTimingConfig("normal", "exit"), (finished) => {
        if (finished) scheduleOnRN(finishClosing);
      });
    } else if (height.value > 0) {
      // Reopened before it finished closing. A fresh sheet opens in onLayout.
      open();
    }
  }, [visible]);

  // The responder is created once, so it reads the latest onClose from a ref.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [panResponder] = useState(() => {
    const snapBack = () => {
      drag.value = withTiming(0, getTimingConfig("fast"));
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_event, gesture) => {
        drag.value = Math.max(gesture.dy, 0);
      },
      onPanResponderRelease: (_event, gesture) => {
        if (
          gesture.dy > height.value * DISMISS_DISTANCE ||
          gesture.vy > DISMISS_VELOCITY
        ) {
          onCloseRef.current();
          return;
        }

        snapBack();
      },
      onPanResponderTerminate: snapBack,
    });
  });

  const fadeStyle = useFadeStyle(progress);

  // The distance isn't known until layout, and the drag moves the same
  // property, so this is its own style rather than `useSlideStyle`.
  const sheetStyle = useAnimatedStyle(() => ({
    // Hidden until measured, so it never flashes in place before sliding up.
    opacity: height.value > 0 ? 1 : 0,
    transform: [{ translateY: (1 - progress.value) * height.value + drag.value }],
  }));

  // Lightens the backdrop as the sheet is dragged away.
  const dragFadeStyle = useAnimatedStyle(() => ({
    opacity: height.value > 0 ? Math.max(1 - drag.value / height.value, 0) : 1,
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* A Modal is a separate window, so gestures inside it need their own root. */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View
          onLayout={(event) => setRootHeight(event.nativeEvent.layout.height)}
          style={{ flex: 1, justifyContent: "flex-end", paddingBottom: keyboardOverlap }}
        >
          <Animated.View
            style={[
              { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
              fadeStyle,
            ]}
          >
            <Animated.View style={[{ flex: 1 }, dragFadeStyle]}>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={{ flex: 1, backgroundColor: colors.overlay }}
              />
            </Animated.View>
          </Animated.View>

          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={onClose}
            onLayout={(event) => {
              const isFirstLayout = height.value === 0;
              height.value = event.nativeEvent.layout.height;
              if (isFirstLayout && visible) open();
            }}
            style={[
              {
                maxHeight:
                  (rootHeight || windowHeight) - keyboardOverlap - insets.top - 12,
                // The keyboard already covers the bottom safe area.
                paddingBottom: isTyping ? 16 : insets.bottom + 16,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                backgroundColor: colors.surface,
              },
              sheetStyle,
            ]}
          >
            <View
              {...panResponder.panHandlers}
              style={{ height: 32, alignItems: "center", justifyContent: "center" }}
            >
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: colors.borderStrong,
                }}
              />
            </View>

            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ paddingHorizontal: 20 }}
              // Off otherwise, so it never competes with swipes in the content.
              scrollEnabled={scrollable || isTyping}
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
