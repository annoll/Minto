import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Input } from "@/components/ui";
import { useTheme } from "@/theme/theme-provider";

type NoteFieldProps = {
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
  onFocusChange: (focused: boolean) => void;
};

/** The note, typed in place with the phone keyboard. */
export function NoteField({
  value,
  onChange,
  editable = true,
  onFocusChange,
}: NoteFieldProps) {
  const { colors } = useTheme();
  return (
    <View className="justify-center px-5">
      <Input
        accessibilityLabel="Note"
        value={value}
        onChangeText={onChange}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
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
