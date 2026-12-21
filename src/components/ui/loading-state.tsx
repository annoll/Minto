import { ActivityIndicator, View } from "react-native";
import { Text } from "./text";

type LoadingStateProps = {
  message?: string;
  fullScreen?: boolean;
};

export function LoadingState({
  message = "Loading...",
  fullScreen = false,
}: LoadingStateProps) {
  return (
    <View
      className={[
        "items-center justify-center gap-3",
        fullScreen ? "flex-1 bg-background" : "py-8",
      ].join(" ")}
    >
      <ActivityIndicator size="small" color="#16A36A" />

      <Text className="text-sm text-text-secondary">{message}</Text>
    </View>
  );
}
