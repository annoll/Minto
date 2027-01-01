import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePlans } from "../hooks/use-plans";
import { LABEL_CLASS } from "./parts";
import { PlanCard } from "./plan-card";

type WalletInstallmentsProps = { walletId: string; version: number; isArchived: boolean };

/** A card's running installments, on its details. */
export function WalletInstallments({ walletId, version, isArchived }: WalletInstallmentsProps) {
  const router = useRouter();
  const { plans } = usePlans(walletId, version);
  const active = plans?.filter((plan) => plan.summary.state === "active") ?? [];

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className={LABEL_CLASS}>Installments</Text>
        <Button title="See all" variant="ghost" size="sm" onPress={() => router.push("/installments")} />
      </View>
      {active.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          onPress={() => router.push({ pathname: "/installments/[id]", params: { id: plan.id } })}
        />
      ))}
      {isArchived ? null : (
        <Button
          title="Add installment"
          variant="outline"
          icon="add"
          onPress={() => router.push({ pathname: "/installments/create", params: { walletId } })}
        />
      )}
    </View>
  );
}
