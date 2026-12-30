import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "react-native";
import { VariableContextProvider } from "nativewind";
import { darkColors, lightColors, type ThemeColors } from "./tokens";
import { accents, DEFAULT_ACCENT, isAccentName, type AccentName } from "./tokens/accents";
import type { ThemeMode } from "./theme";

export type ThemePreference = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "@minto/theme-preference";
const ACCENT_STORAGE_KEY = "@minto/accent";

type ThemeContextValue = {
  mode: ThemeMode;
  preference: ThemePreference;
  colors: ThemeColors;
  setPreference: (preference: ThemePreference) => void;
  accent: AccentName;
  setAccent: (accent: AccentName) => void;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();

  const [preference, setPreferenceState] =
    useState<ThemePreference>("system");
  const [accent, setAccentState] = useState<AccentName>(DEFAULT_ACCENT);

  useEffect(() => {
    let mounted = true;

    async function loadPreference() {
      try {
        const [saved, savedAccent] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(ACCENT_STORAGE_KEY),
        ]);

        if (mounted && isAccentName(savedAccent)) setAccentState(savedAccent);

        if (
          mounted &&
          (saved === "light" || saved === "dark" || saved === "system")
        ) {
          setPreferenceState(saved);
        }
      } catch (error) {
        console.warn("Could not load theme preference:", error);
      }
    }

    loadPreference();

    return () => {
      mounted = false;
    };
  }, []);

  const setPreference = (nextPreference: ThemePreference) => {
    setPreferenceState(nextPreference);

    AsyncStorage.setItem(THEME_STORAGE_KEY, nextPreference).catch((error) => {
      console.warn("Could not save theme preference:", error);
    });
  };

  const setAccent = (nextAccent: AccentName) => {
    setAccentState(nextAccent);

    AsyncStorage.setItem(ACCENT_STORAGE_KEY, nextAccent).catch((error) => {
      console.warn("Could not save accent color:", error);
    });
  };

  const mode: ThemeMode =
    preference === "system"
      ? systemColorScheme === "dark"
        ? "dark"
        : "light"
      : preference;

  const colors: ThemeColors = useMemo(
    () => ({
      ...(mode === "dark" ? darkColors : lightColors),
      ...accents[accent][mode],
    }),
    [mode, accent],
  );

  const variables = useMemo(
    () => ({
      "--color-background": colors.background,
      "--color-surface": colors.surface,
      "--color-surface-secondary": colors.surfaceSecondary,
      "--color-text-primary": colors.textPrimary,
      "--color-text-secondary": colors.textSecondary,
      "--color-text-tertiary": colors.textTertiary,
      "--color-text-inverse": colors.textInverse,
      "--color-primary": colors.primary,
      "--color-primary-pressed": colors.primaryPressed,
      "--color-primary-subtle": colors.primarySubtle,
      "--color-on-primary": colors.onPrimary,
      "--color-primary-text": colors.primaryText,
      "--color-primary-strong": colors.primaryStrong,
      "--color-border": colors.border,
      "--color-border-strong": colors.borderStrong,
      "--color-income": colors.income,
      "--color-expense": colors.expense,
      "--color-success": colors.success,
      "--color-warning": colors.warning,
      "--color-info": colors.info,
    }),
    [colors],
  );

  const value = useMemo(
    () => ({
      mode,
      preference,
      colors,
      setPreference,
      accent,
      setAccent,
      setMode: (nextMode: ThemeMode) => setPreference(nextMode),
      toggleTheme: () =>
        setPreference(mode === "light" ? "dark" : "light"),
    }),
    [mode, preference, accent, colors],
  );

  return (
    <ThemeContext.Provider value={value}>
      <VariableContextProvider value={variables}>
        {children}
      </VariableContextProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
