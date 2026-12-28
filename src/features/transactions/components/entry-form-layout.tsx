import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NumericKeypad } from "@/components/ui";

type EntryFormLayoutProps = {
  header: ReactNode;
  /** The fields above the keypad. They scroll on small screens. */
  children: ReactNode;
  /** The text the keypad edits. */
  amount: string;
  onChangeAmount: (value: string) => void;
  disabled?: boolean;
  /**
   * Hides the keypad and buttons, such as while the system keyboard is open.
   * Their space is kept, so the fields don't move.
   */
  keypadHidden?: boolean;
  /** Buttons under the keypad. */
  actions: ReactNode;
};

/** A full screen for typing an entry: fields on top, keypad at the bottom. */
export function EntryFormLayout({
  header,
  children,
  amount,
  onChangeAmount,
  disabled,
  keypadHidden = false,
  actions,
}: EntryFormLayoutProps) {
  const insets = useSafeAreaInsets();
  // The tallest the screen has been, which is its height without the keyboard.
  const [fullHeight, setFullHeight] = useState(0);

  return (
    <View
      className="flex-1 bg-background"
      onLayout={(event) => {
        const { height } = event.nativeEvent.layout;
        setFullHeight((current) => Math.max(current, height));
      }}
    >
      {/*
       * Keeps its full height if Android shrinks the window for the keyboard,
       * so the keyboard covers the keypad and nothing moves.
       */}
      <View
        style={[
          { paddingTop: insets.top + 12 },
          fullHeight ? { height: fullHeight } : { flex: 1 },
        ]}
      >
        {header}

        {/* Scrolls only when a small screen leaves too little room. */}
        <ScrollView
          className="flex-1"
          // Lets a category or the date be tapped while the keyboard is open.
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, gap: 12, paddingVertical: 12 }}
        >
          {children}
        </ScrollView>

        <View
          className="gap-3 rounded-t-3xl bg-surface-secondary px-5 pt-3"
          // Keeps a gap above the system navigation bar.
          style={{ paddingBottom: insets.bottom + 12, opacity: keypadHidden ? 0 : 1 }}
          pointerEvents={keypadHidden ? "none" : "auto"}
          accessibilityElementsHidden={keypadHidden}
          importantForAccessibility={keypadHidden ? "no-hide-descendants" : "auto"}
        >
          <NumericKeypad value={amount} onChange={onChangeAmount} disabled={disabled} />

          {actions}
        </View>
      </View>
    </View>
  );
}
