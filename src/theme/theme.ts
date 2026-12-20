import {
  lightColors,
  darkColors,
  type ThemeColors,
} from "./tokens";

export type ThemeMode = "light" | "dark";

export type Theme = {
  mode: ThemeMode;
  colors: ThemeColors;
};

export const themes: Record<ThemeMode, Theme> = {
  light: {
    mode: "light",
    colors: lightColors,
  },
  dark: {
    mode: "dark",
    colors: darkColors,
  },
};

export function getTheme(mode: ThemeMode): Theme {
  return themes[mode];
}
