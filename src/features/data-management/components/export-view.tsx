import { useState } from "react";
import { View } from "react-native";
import { FilterChip } from "@/components/ui/filter-chip";
import { LoadingState } from "@/components/ui/loading-state";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Text } from "@/components/ui/text";
import { DateField } from "@/features/transactions/components/date-field";
import { TYPE_FILTERS } from "@/features/transactions/components/history-filters";
import { useExport } from "../hooks/use-export";
import type { RangePreset } from "../utils/export-csv";
import { DataScreen } from "./data-screen";
import { Section } from "./parts";
import { SaveButtons } from "./save-buttons";

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

export function ExportView({ onBack }: { onBack: () => void }) {
  const form = useExport();
  const [isPickingWallet, setIsPickingWallet] = useState(false);
  const wallet = form.wallets.find((item) => item.id === form.walletId);

  return (
    <DataScreen
      title="Export CSV"
      onBack={onBack}
      footer={
        <>
          <Text
            accessibilityLiveRegion="polite"
            className="text-center text-sm font-semibold text-text-primary"
          >
            {form.count === 0
              ? "No transactions to export"
              : `${form.count} ${form.count === 1 ? "transaction" : "transactions"}`}
          </Text>
          <SaveButtons busy={form.busy} disabled={form.count === 0} onPress={form.save} />
        </>
      }
    >
      {form.isLoading ? <LoadingState /> : null}
      {form.error ? <Text className="text-sm text-expense">{form.error}</Text> : null}

      <Section title="Date range">
        <View className="flex-row flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <FilterChip
              key={preset.value}
              label={preset.label}
              selected={form.preset === preset.value}
              onPress={() => form.setPreset(preset.value)}
            />
          ))}
        </View>

        {form.preset === "custom" ? (
          <View className="flex-row items-center gap-3">
            <DateField name="From" value={form.range.from} onChange={form.setFrom} />
            <Text className="text-sm text-text-secondary">to</Text>
            <DateField name="To" value={form.range.to} onChange={form.setTo} />
          </View>
        ) : null}
      </Section>

      <Section title="Type">
        <View className="flex-row flex-wrap gap-2">
          {TYPE_FILTERS.map((type) => (
            <FilterChip
              key={type.value}
              label={type.label}
              selected={form.type === type.value}
              onPress={() => form.setType(type.value)}
            />
          ))}
        </View>
      </Section>

      <Section title="Wallet">
        <FilterChip
          icon="wallet-outline"
          label={wallet?.name ?? "All wallets"}
          selected={form.walletId !== null}
          onPress={() => setIsPickingWallet(true)}
        />
      </Section>

      <OptionSheet<string | null>
        visible={isPickingWallet}
        title="Wallet"
        options={[
          { value: null, label: "All wallets" },
          ...form.wallets.map((item) => ({
            value: item.id,
            label: item.isArchived ? `${item.name} (archived)` : item.name,
          })),
        ]}
        value={form.walletId}
        onChange={form.setWalletId}
        onClose={() => setIsPickingWallet(false)}
      />
    </DataScreen>
  );
}
