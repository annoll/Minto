import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "@/components/layout/screen-header";

type DataScreenProps = {
  title: string;
  onBack: () => void;
  children: ReactNode;
  /** Stays at the bottom of the screen, under the scrolling content. */
  footer?: ReactNode;
};

/** The shell of the Data & backup screens. */
export function DataScreen({ title, onBack, children, footer }: DataScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: footer ? 24 : insets.bottom + 32,
          paddingHorizontal: 20,
          gap: 24,
        }}
      >
        <ScreenHeader title={title} onBack={onBack} />
        {children}
      </ScrollView>

      {footer ? (
        <View className="gap-2 px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
