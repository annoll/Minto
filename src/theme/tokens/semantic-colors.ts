import { palette } from "./colors";

export const lightColors = {
  background: palette.neutral[50],
  surface: palette.neutral[0],
  surfaceSecondary: palette.neutral[100],

  textPrimary: palette.neutral[900],
  textSecondary: palette.neutral[600],
  textTertiary: palette.neutral[500],
  textInverse: palette.neutral[0],

  primary: palette.green[500],
  primaryPressed: palette.green[600],
  primarySubtle: palette.green[50],
  onPrimary: palette.neutral[0],

  border: palette.neutral[200],
  borderStrong: palette.neutral[300],

  income: palette.green[600],
  expense: palette.red[500],
  success: palette.green[600],
  warning: palette.orange[500],
  info: palette.blue[500],

  overlay: "rgba(11, 16, 13, 0.45)",
} as const;

export const darkColors = {
  background: palette.neutral[950],
  surface: palette.neutral[900],
  surfaceSecondary: palette.neutral[800],

  textPrimary: palette.neutral[50],
  textSecondary: palette.neutral[300],
  textTertiary: palette.neutral[400],
  textInverse: palette.neutral[950],

  primary: palette.green[400],
  primaryPressed: palette.green[300],
  primarySubtle: palette.green[900],
  onPrimary: palette.neutral[950],

  border: palette.neutral[800],
  borderStrong: palette.neutral[700],

  income: palette.green[400],
  expense: "#F07878",
  success: palette.green[400],
  warning: "#F2B45F",
  info: "#80A9EB",

  overlay: "rgba(0, 0, 0, 0.65)",
} as const;

export type ThemeColors = { [Key in keyof typeof lightColors]: string };
