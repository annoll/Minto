import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, type ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/theme-provider";
import { Appear } from "@/components/ui/appear";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TOP_FADE_HEIGHT } from "@/components/ui/top-fade";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { BalanceHero } from "@/features/home/components/balance-hero";
import { BudgetCard } from "@/features/home/components/budget-card";
import { GoalsSection } from "@/features/home/components/goals-section";
import { HomeSummary } from "@/features/home/components/home-summary";
import { OverviewCards } from "@/features/home/components/overview-cards";
import { useIsHomeEmpty } from "@/features/home/hooks/use-is-home-empty";
import { useNameStore } from "@/features/profile/name-store";

const RECENT_COUNT = 5;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const userName = useNameStore((state) => state.name);
  const { isEmpty, hasGoals } = useIsHomeEmpty();
  // Sections fade in only when the first data replaces the empty Home, not on
  // every launch.
  const wasEmpty = useRef(false);
  if (isEmpty) wasEmpty.current = true;

  function reveal(index: number, section: ReactNode) {
    return wasEmpty.current ? <Appear index={index}>{section}</Appear> : section;
  }

  const now = new Date();
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);

  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-center justify-between px-5">
        <View className="flex-1">
          <Text className="text-sm font-medium text-text-secondary">
            {date}
          </Text>

          <Text className="mt-1 text-2xl font-bold text-text-primary">
            {userName ? `${greeting}, ${userName}` : greeting}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            className="h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons
              name="notifications-outline"
              size={21}
              color={colors.textSecondary}
            />
            <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-primary" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/settings")}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            className="h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons
              name="settings-outline"
              size={21}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      {isEmpty ? (
        // Only Minto and the balance, with what to do next in the middle.
        <View
          className="flex-1"
          style={{ paddingTop: TOP_FADE_HEIGHT, paddingBottom: insets.bottom + 110 }}
        >
          <BalanceHero />
          <View className="flex-1 justify-center">
            <EmptyState
              plain
              icon="newspaper-outline"
              title="Nothing here yet"
              description="Add a wallet, then tap + to record your first expense or income. Your summary will show up here."
            />
          </View>
        </View>
      ) : (
        // Everything under the greeting scrolls together. The bottom inset
        // leaves room for the floating tab bar.
        <TransactionList
          limit={RECENT_COUNT}
          bottomInset={insets.bottom + 110}
          fade
          header={
            <View className="gap-4">
              <BalanceHero />
              {isEmpty === false ? (
                <>
                  <HomeSummary />
                  {reveal(1, <OverviewCards />)}
                  {reveal(2, <BudgetCard />)}
                  {hasGoals ? reveal(3, <GoalsSection />) : null}

                  {reveal(
                    4,
                    <View className="flex-row items-center justify-between pl-5 pr-2">
                      <Text
                        accessibilityRole="header"
                        className="text-lg font-bold text-text-primary"
                      >
                        Recent transactions
                      </Text>
                      <Button
                        title="See all"
                        variant="ghost"
                        size="sm"
                        onPress={() => router.navigate("/history")}
                      />
                    </View>,
                  )}
                </>
              ) : null}
            </View>
          }
        />
      )}
    </View>
  );
}
