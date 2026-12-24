import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddTransactionForm } from "@/features/transactions/components/add-transaction-form";

export default function AddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { type } = useLocalSearchParams<{ type?: string }>();

  if (type === "expense" || type === "income") {
    return (
      <AddTransactionForm
        key={type}
        initialType={type}
        onClose={() => router.back()}
        onAddWallet={() => router.push("/wallet-form")}
      />
    );
  }

  const actions = [
    { label: "Expense", icon: "arrow-up-circle", color: "#DC5555" },
    { label: "Income", icon: "arrow-down-circle", color: "#128457" },
    { label: "Transfer", icon: "swap-horizontal", color: "#5288D9" },
  ] as const;

  return (
    <View
      className="flex-1 bg-background px-6 pt-5"
      style={{ paddingBottom: Math.max(insets.bottom, 20) }}
    >
      <View className="mb-8 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-text-primary">
          Add transaction
        </Text>

        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Close"
          className="h-10 w-10 items-center justify-center rounded-full bg-surface-secondary"
        >
          <Ionicons name="close" size={22} color="#566159" />
        </Pressable>
      </View>

      <View className="gap-3">
        {actions.map((action) => (
          <Pressable
            key={action.label}
            // Transfers aren't wired up here yet.
            onPress={() =>
              action.label === "Transfer"
                ? router.back()
                : router.setParams({ type: action.label.toLowerCase() })
            }
            className="flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-4"
          >
            <Ionicons
              name={action.icon}
              size={30}
              color={action.color}
            />

            <Text className="flex-1 text-base font-semibold text-text-primary">
              {action.label}
            </Text>

            <Ionicons
              name="chevron-forward"
              size={20}
              color="#9AA69E"
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
