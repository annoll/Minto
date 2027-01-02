import { Tabs } from "expo-router";
import { CustomTabBar } from "../../components/navigation/custom-tab-bar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "shift",
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="wallets" />
      <Tabs.Screen name="history" />
    </Tabs>
  );
}
