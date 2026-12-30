import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Animated, { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useFadeStyle, useSlideStyle } from "../../../theme/reanimated-animations";
import { getTimingConfig } from "../../../theme/reanimated-motion";
import { Toast } from "./toast";
import { ToastContext, type ToastApi, type ToastOptions } from "./use-toast";

const DEFAULT_DURATION = 4000;
/** How far above its resting place the toast starts. */
const SLIDE_DISTANCE = -24;

type ActiveToast = ToastOptions & { id: number };

/**
 * Renders the toast above everything inside it, and gives `useToast()` to all
 * screens. There is one toast at a time: a new one replaces the old one.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const nextId = useRef(0);
  const progress = useSharedValue(0);

  const fadeStyle = useFadeStyle(progress);
  const slideStyle = useSlideStyle(progress, SLIDE_DISTANCE);

  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    setToast({ ...options, id: nextId.current });
  }, []);

  // Only removes the toast that was animating out, never a newer one.
  const remove = useCallback((id: number) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  const dismiss = useCallback(() => {
    const id = nextId.current;

    progress.value = withTiming(0, getTimingConfig("fast", "exit"), (finished) => {
      if (finished) scheduleOnRN(remove, id);
    });
  }, [progress, remove]);

  // Each new toast animates in and starts its own timer.
  useEffect(() => {
    if (!toast) return;

    progress.value = 0;
    progress.value = withTiming(1, getTimingConfig("normal", "enter"));

    const duration = toast.duration ?? DEFAULT_DURATION;
    if (duration <= 0) return;

    const timer = setTimeout(dismiss, duration);
    return () => clearTimeout(timer);
  }, [toast, progress, dismiss]);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (options) => show({ ...options, variant: "success" }),
      error: (options) => show({ ...options, variant: "error" }),
      warning: (options) => show({ ...options, variant: "warning" }),
      info: (options) => show({ ...options, variant: "info" }),
      dismiss,
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            {
              position: "absolute",
              top: insets.top + 8,
              left: 16,
              right: 16,
              alignItems: "center",
            },
            fadeStyle,
            slideStyle,
          ]}
        >
          <Toast
            title={toast.title}
            description={toast.description}
            variant={toast.variant}
            icon={toast.icon}
            action={toast.action}
            onDismiss={dismiss}
          />
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}
