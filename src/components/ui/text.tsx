import { StyleSheet, Text as RNText, type TextProps } from "react-native";
import { getFontFamily, getWeightFromClassName } from "../../theme/tokens";

/**
 * The app's Text. Use this instead of `Text` from react-native so every
 * label uses Rubik. It reads the weight from `font-medium` / `font-semibold` /
 * `font-bold` classes (or a `fontWeight` style) and picks the matching
 * Rubik family, because Android can't choose a weight inside a custom font.
 */
export function Text({ className, style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const { fontWeight, ...rest } = flat;
  const weight = fontWeight ?? getWeightFromClassName(className);

  return (
    <RNText
      {...props}
      className={className}
      style={[rest, { fontFamily: getFontFamily(weight), fontWeight: "normal" }]}
    />
  );
}
