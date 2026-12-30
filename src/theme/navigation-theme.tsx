import { useMemo, type ReactNode } from "react";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { useTheme } from "./theme-provider";

/**
 * Gives the navigators the app's colors. They paint their own background behind
 * every screen, and without this it is Expo Router's light gray even in dark
 * mode, which flashes while going back.
 */
export function NavigationTheme({ children }: { children: ReactNode }) {
  const { mode, colors } = useTheme();

  const theme = useMemo(() => {
    const base = mode === "dark" ? DarkTheme : DefaultTheme;

    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primaryText,
        background: colors.background,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
      },
    };
  }, [mode, colors]);

  return <ThemeProvider value={theme}>{children}</ThemeProvider>;
}
