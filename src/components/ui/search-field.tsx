import { useEffect, useRef, type ComponentRef } from "react";
import { Keyboard, Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme/theme-provider";
import { Input } from "./input";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/** A search box with a magnifier and, once something is typed, a clear button. */
export function SearchField({ value, onChange, placeholder }: SearchFieldProps) {
  const { colors } = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Android's back button hides the keyboard but leaves the input focused.
  useEffect(() => {
    const hidden = Keyboard.addListener("keyboardDidHide", () => inputRef.current?.blur());

    return () => hidden.remove();
  }, []);

  return (
    <View className="justify-center">
      <Input
        ref={inputRef}
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        className="pl-11 pr-11"
      />
      {/* Lets a tap on the icon reach the input under it. */}
      <View pointerEvents="none" style={{ position: "absolute", left: 14 }}>
        <Ionicons name="search" size={18} color={colors.textTertiary} />
      </View>
      {value ? (
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          style={{ position: "absolute", right: 14 }}
        >
          <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}
