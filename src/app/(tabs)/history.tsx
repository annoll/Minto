import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";
import { HistoryView } from "@/features/transactions/components/history-view";

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <View className="px-5">
        <ScreenHeader title="History" subtitle="Every peso, in and out." size="large" />
      </View>

      {/* The bottom inset leaves room for the floating tab bar. */}
      <HistoryView bottomInset={insets.bottom + 110} />
    </View>
  );
}
