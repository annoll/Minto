import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "../../theme/theme-provider";
import { Text } from "./text";

/** Local data usually arrives sooner than this, so nothing flashes. */
const SHOW_AFTER_MS = 300;

type LoadingStateProps = {
  message?: string;
  fullScreen?: boolean;
};

export function LoadingState({
  message = "Loading...",
  fullScreen = false,
}: LoadingStateProps) {
  const { colors } = useTheme();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      className={[
        "items-center justify-center gap-3",
        fullScreen ? "flex-1 bg-background" : "py-8",
      ].join(" ")}
    >
      {isSlow ? (
        <>
          <ActivityIndicator size="small" color={colors.primaryText} />

          <Text className="text-sm text-text-secondary">{message}</Text>
        </>
      ) : null}
    </View>
  );
}
