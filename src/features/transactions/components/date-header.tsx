import { memo } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";

/** The day above a group of transactions. It is opaque so it can stick. */
export const DateHeader = memo(function DateHeader({ title }: { title: string }) {
  return (
    <View className="bg-background px-5 pb-1 pt-4">
      <Text
        accessibilityRole="header"
        className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
      >
        {title}
      </Text>
    </View>
  );
});
