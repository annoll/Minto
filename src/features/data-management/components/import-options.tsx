import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import type { useImport } from "../hooks/use-import";
import { IMPORT_FIELDS, type ImportField } from "../utils/import-plan";
import { Section } from "./parts";
import { PickerRow } from "./picker-row";

type Form = ReturnType<typeof useImport>;

type ChoiceProps = { label: string; help?: string; children: ReactNode };

function Choice({ label, help, children }: ChoiceProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-text-secondary">{label}</Text>
      {children}
      {help ? <Text className="text-xs leading-5 text-text-tertiary">{help}</Text> : null}
    </View>
  );
}

/** Which column is which, and how to read and save the rows. */
export function ImportOptions({ form }: { form: Form }) {
  const [picking, setPicking] = useState<ImportField | "defaultWallet" | null>(null);
  const header = form.file?.header ?? [];
  const wallets = (form.records?.wallets ?? []).filter((wallet) => !wallet.isArchived);
  const columnName = (index: number) => header[index]?.trim() || `Column ${index + 1}`;
  const field = IMPORT_FIELDS.find((item) => item.field === picking);
  const close = () => setPicking(null);

  return (
    <>
      <Section title="Match columns">
        <View className="rounded-2xl bg-surface px-4 py-1">
          {IMPORT_FIELDS.map((item) => {
            const index = form.mapping[item.field];

            return (
              <PickerRow
                key={item.field}
                label={item.required ? `${item.label} *` : item.label}
                value={index === null ? "Not used" : columnName(index)}
                isEmpty={index === null}
                onPress={() => setPicking(item.field)}
              />
            );
          })}
        </View>
      </Section>

      <Section title="Options">
        <View className="gap-4 rounded-2xl bg-surface p-4">
          <PickerRow
            label="Wallet for rows without one"
            value={wallets.find((wallet) => wallet.id === form.walletId)?.name ?? "None"}
            isEmpty={form.walletId === null}
            onPress={() => setPicking("defaultWallet")}
          />

          {form.mapping.type === null ? (
            <Choice
              label="Without a type column"
              help={
                form.typeRule === "sign"
                  ? "Negative amounts are expenses, the rest are income."
                  : undefined
              }
            >
              <SegmentedControl
                accessibilityLabel="Without a type column"
                value={form.typeRule}
                onChange={form.setTypeRule}
                options={[
                  { value: "sign", label: "By sign" },
                  { value: "expense", label: "Expense" },
                  { value: "income", label: "Income" },
                ]}
              />
            </Choice>
          ) : null}

          {form.hasDatesToOrder ? (
            <Choice label="Dates such as 03/04/2026 mean">
              <SegmentedControl
                accessibilityLabel="Date format"
                value={form.dateOrder}
                onChange={form.setDateOrder}
                options={[
                  { value: "mdy", label: "March 4" },
                  { value: "dmy", label: "April 3" },
                ]}
              />
            </Choice>
          ) : null}

          <Choice
            label="Wallet balances"
            help={
              form.balanceMode === "keep"
                ? "For past records your balances already include. An adjustment named “CSV import” appears in History."
                : "Expenses lower the balance and income raises it."
            }
          >
            <SegmentedControl
              accessibilityLabel="Wallet balances"
              value={form.balanceMode}
              onChange={form.setBalanceMode}
              options={[
                { value: "keep", label: "Keep as is" },
                { value: "update", label: "Update" },
              ]}
            />
          </Choice>
        </View>
      </Section>

      <OptionSheet<number | null>
        visible={field !== undefined}
        title={field?.label ?? ""}
        options={[
          { value: null, label: "Not used" },
          ...header.map((_, index) => ({ value: index, label: columnName(index) })),
        ]}
        value={field ? form.mapping[field.field] : null}
        onChange={(index) => field && form.mapColumn(field.field, index)}
        onClose={close}
      />
      <OptionSheet<string | null>
        visible={picking === "defaultWallet"}
        title="Wallet"
        options={wallets.map((wallet) => ({ value: wallet.id, label: wallet.name }))}
        value={form.walletId}
        onChange={form.setWalletId}
        onClose={close}
      />
    </>
  );
}
