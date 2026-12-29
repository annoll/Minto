import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "./text";

/** A titled group of content. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text
        accessibilityRole="header"
        className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
      >
        {title}
      </Text>
      {children}
    </View>
  );
}
