import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { CONFIRM_WORD, useDeleteData } from "../hooks/use-delete-data";
import { DataScreen } from "./data-screen";
import { ExportJsonSheet } from "./export-json-sheet";
import { Notice, Section, SummaryList } from "./parts";

type DeleteDataViewProps = { onBack: () => void; onDeleted: () => void };

export function DeleteDataView({ onBack, onDeleted }: DeleteDataViewProps) {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const form = useDeleteData(onDeleted);
  const { summary } = form;

  return (
    <DataScreen
      title="Delete all data"
      onBack={onBack}
      footer={
        <Button
          title="Delete all data"
          variant="danger"
          size="lg"
          className="rounded-2xl"
          loading={form.busy === "delete"}
          disabled={!form.isUnlocked || form.busy !== null}
          onPress={form.confirmDelete}
        />
      }
    >
      <Notice icon="warning-outline" tone="danger">
        This permanently removes your records from this phone. It can't be undone.
      </Notice>

      {summary ? (
        <Section title="Will be deleted">
          <SummaryList
            rows={[
              { label: "Wallets", value: String(summary.wallets) },
              { label: "Transactions", value: String(summary.transactions) },
              { label: "Budgets", value: String(summary.budgets) },
              { label: "Goals", value: String(summary.goals) },
              { label: "Your categories", value: String(summary.categories) },
            ]}
          />
          <Text className="text-xs leading-5 text-text-secondary">
            Built-in categories, your appearance setting and Minto's outfit stay. JSON
            and CSV files you saved are not touched.
          </Text>
        </Section>
      ) : null}

      <Button
        title="Export JSON first"
        variant="secondary"
        disabled={form.busy !== null}
        onPress={() => setIsBackingUp(true)}
      />

      <Input
        label={`Type ${CONFIRM_WORD} to confirm`}
        accessibilityLabel={`Type ${CONFIRM_WORD} to confirm`}
        value={form.typed}
        onChangeText={form.setTyped}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder={CONFIRM_WORD}
      />

      {form.error ? (
        <Text accessibilityRole="alert" className="text-sm text-expense">
          {form.error}
        </Text>
      ) : null}

      <ExportJsonSheet visible={isBackingUp} onClose={() => setIsBackingUp(false)} />
    </DataScreen>
  );
}
