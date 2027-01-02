import "../global.css";

import { Rubik_400Regular } from "@expo-google-fonts/rubik/400Regular";
import { Rubik_500Medium } from "@expo-google-fonts/rubik/500Medium";
import { Rubik_600SemiBold } from "@expo-google-fonts/rubik/600SemiBold";
import { Rubik_700Bold } from "@expo-google-fonts/rubik/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";

import { db } from "../db/client";
import migrations from "../../drizzle/migrations";
import { useReminderTaps } from "../features/installments/hooks/use-reminder-taps";
import { useReminderSync } from "../features/installments/hooks/use-reminder-sync";
import { usePostCharges } from "../features/installments/hooks/use-post-charges";
import { ToastProvider } from "../components/ui/toast";
import { NavigationTheme } from "../theme/navigation-theme";
import { ThemeProvider } from "../theme/theme-provider";

// The splash stays up until the database and fonts are ready.
SplashScreen.preventAutoHideAsync();

// Forms slide up over the screen; the others are pushed in from the right.
const MODAL = { presentation: "modal", animation: "slide_from_bottom" } as const;
const PUSHED = { animation: "slide_from_right" } as const;

/** Rendered inside the toast provider, beside the screens it navigates. */
function ReminderTaps() {
  useReminderTaps();
  return null;
}

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);
  const [fontsLoaded, fontError] = useFonts({
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
    Rubik_700Bold,
  });

  const charged = usePostCharges(success);
  useReminderSync(charged);

  // The error screen has to be seen too.
  useEffect(() => {
    if (error) SplashScreen.hide();
  }, [error]);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-6">
        <Text className="text-lg font-bold text-red-600">
          Database initialization failed
        </Text>
        <Text className="mt-2 text-center text-sm text-gray-600">
          {error.message}
        </Text>
      </View>
    );
  }

  // If the fonts fail to load, carry on with the system font instead of blocking the app.
  if (!success || !charged || (!fontsLoaded && !fontError)) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={() => SplashScreen.hide()}>
    <ThemeProvider>
      <NavigationTheme>
      <ToastProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />

        <Stack.Screen name="transactions/create" options={MODAL} />
        <Stack.Screen name="transactions/[id]" options={PUSHED} />
        <Stack.Screen name="transactions/edit/[id]" options={MODAL} />

        <Stack.Screen name="wallets/create" options={MODAL} />
        <Stack.Screen name="wallets/edit/[id]" options={MODAL} />

        <Stack.Screen name="budgets/index" options={PUSHED} />
        <Stack.Screen name="budgets/[categoryId]" options={MODAL} />

        <Stack.Screen name="goals/index" options={PUSHED} />
        <Stack.Screen name="goals/create" options={MODAL} />
        <Stack.Screen name="goals/[id]" options={PUSHED} />
        <Stack.Screen name="goals/edit/[id]" options={MODAL} />

        <Stack.Screen name="installments/index" options={PUSHED} />
        <Stack.Screen name="installments/completed" options={PUSHED} />
        <Stack.Screen name="installments/create" options={MODAL} />
        <Stack.Screen name="installments/[id]" options={PUSHED} />
        <Stack.Screen name="installments/edit/[id]" options={MODAL} />

        <Stack.Screen name="refunds/index" options={PUSHED} />
        <Stack.Screen name="refunds/create" options={MODAL} />
        <Stack.Screen name="refunds/edit/[id]" options={MODAL} />

        <Stack.Screen name="categories/index" options={PUSHED} />
        <Stack.Screen name="categories/create" options={MODAL} />
        <Stack.Screen name="categories/edit/[id]" options={MODAL} />

        <Stack.Screen name="data/import-json" options={PUSHED} />
        <Stack.Screen name="data/restore-csv" options={PUSHED} />
        <Stack.Screen name="data/import" options={PUSHED} />
        <Stack.Screen name="data/export" options={PUSHED} />
        <Stack.Screen name="data/delete" options={PUSHED} />

        <Stack.Screen name="wardrobe" options={PUSHED} />
        <Stack.Screen name="settings" options={PUSHED} />
      </Stack>
      <ReminderTaps />
      </ToastProvider>
      </NavigationTheme>
    </ThemeProvider>
    </GestureHandlerRootView>
  );
}
