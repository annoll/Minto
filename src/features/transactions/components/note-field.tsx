import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Keyboard, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Input, PressableScale, Text } from "@/components/ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { duration } from "@/theme/tokens";
import { useTheme } from "@/theme/theme-provider";

type NoteFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

/**
 * Shows the note and edits it in a bottom sheet, so the phone keyboard never
 * moves the rest of the screen.
 */
export function NoteField({ value, onChange }: NoteFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // `autoFocus` can run before the sheet's window is ready for the keyboard.
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => inputRef.current?.focus(), duration.moderate);

    return () => clearTimeout(timer);
  }, [open]);

  function close() {
    Keyboard.dismiss();
    setOpen(false);
  }

  return (
    <>
      <PressableScale
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value ? `Note: ${value}` : "Add a note"}
        className="mx-5 h-12 flex-row items-center gap-3 rounded-xl border border-border bg-surface px-4"
      >
        <Ionicons name="create-outline" size={18} color={colors.textTertiary} />
        <Text
          numberOfLines={1}
          className={["flex-1 text-base", value ? "text-text-primary" : "text-text-tertiary"].join(" ")}
        >
          {value || "Add a note..."}
        </Text>
      </PressableScale>

      <BottomSheet visible={open} onClose={close}>
        <View className="gap-3">
          <Text className="text-lg font-bold text-text-primary">Note</Text>
          <Input
            ref={inputRef}
            tone="background"
            accessibilityLabel="Note"
            value={value}
            onChangeText={onChange}
            placeholder="What was it for?"
            maxLength={100}
            returnKeyType="done"
            onSubmitEditing={close}
          />
          <Button title="Done" pill onPress={close} />
        </View>
      </BottomSheet>
    </>
  );
}
