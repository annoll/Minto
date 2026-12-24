import { useEffect, useRef, type ComponentRef } from "react";
import { Keyboard, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Input } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";

type NoteFieldProps = {
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
};

/** The note, typed in place with the phone keyboard. */
export function NoteField({ value, onChange, editable = true }: NoteFieldProps) {
  const { colors } = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Android's back button hides the keyboard but leaves the input focused.
  useEffect(() => {
    const hidden = Keyboard.addListener("keyboardDidHide", () => inputRef.current?.blur());

    return () => hidden.remove();
  }, []);

  return (
    <View className="justify-center px-5">
      <Input
        ref={inputRef}
        accessibilityLabel="Note"
        value={value}
        onChangeText={onChange}
        placeholder="Add a note..."
        maxLength={100}
        returnKeyType="done"
        editable={editable}
        className="pl-11"
      />
      {/* Lets a tap on the icon reach the input under it. */}
      <View pointerEvents="none" style={{ position: "absolute", left: 36 }}>
        <Ionicons name="create-outline" size={18} color={colors.textTertiary} />
      </View>
    </View>
  );
}
