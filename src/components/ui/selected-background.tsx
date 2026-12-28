import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme/theme-provider";

/**
 * The tint behind a selected choice. Put it first inside the choice, and render
 * it only while selected: on Android, a color added to a view already on screen
 * loses its rounded corners, so it has to arrive as a new view.
 */
export function SelectedBackground({ radius = 16 }: { radius?: number }) {
  const { colors } = useTheme();

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radius, backgroundColor: colors.primarySubtle },
      ]}
    />
  );
}
