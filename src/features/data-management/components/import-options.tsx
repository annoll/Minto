import { ScrollView, View } from "react-native";
import { Dropdown, DropdownOption } from "@/components/ui/dropdown";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Text } from "@/components/ui/text";
import type { useImport } from "../hooks/use-import";
import { IMPORT_FIELDS } from "../utils/import-plan";
import { BalanceChoice, Choice } from "./balance-choice";
import { Section } from "./parts";
import { PickerRow } from "./picker-row";

type Form = ReturnType<typeof useImport>;

/** Which column is which, and how to read and save the rows. */
export function ImportOptions({ form }: { form: Form }) {
  const header = form.file?.header ?? [];
  const wallets = (form.records?.wallets ?? []).filter((wallet) => !wallet.isArchived);
  const columnName = (index: number) => header[index]?.trim() || `Column ${index + 1}`;

  return (
    <>
      <Section title="Match columns">
        <View className="rounded-2xl bg-surface px-4 py-1">
          {IMPORT_FIELDS.map((item) => {
            const index = form.mapping[item.field];

            const choices = [
              { value: null, label: "Not used" },
              ...header.map((_, column) => ({ value: column, label: columnName(column) })),
            ];

            return (
              <Dropdown
                key={item.field}
                width={240}
                align="right"
                trigger={(open) => (
                  <PickerRow
                    label={item.required ? `${item.label} *` : item.label}
                    value={index === null ? "Not used" : columnName(index)}
                    isEmpty={index === null}
                    onPress={open}
                  />
                )}
              >
                {(close) => (
                  <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                    {choices.map((choice) => (
                      <DropdownOption
                        key={String(choice.value)}
                        label={choice.label}
                        selected={choice.value === index}
                        onPress={() => {
                          form.mapColumn(item.field, choice.value);
                          close();
                        }}
                      />
                    ))}
                  </ScrollView>
                )}
              </Dropdown>
            );
          })}
        </View>
      </Section>

      <Section title="Options">
        <View className="gap-4 rounded-2xl bg-surface p-4">
          <Dropdown
            width={240}
            align="right"
            trigger={(open) => (
              <PickerRow
                label="Wallet for rows without one"
                value={wallets.find((wallet) => wallet.id === form.walletId)?.name ?? "None"}
                isEmpty={form.walletId === null}
                onPress={open}
              />
            )}
          >
            {(close) => (
              <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                {wallets.map((wallet) => (
                  <DropdownOption
                    key={wallet.id}
                    label={wallet.name}
                    selected={wallet.id === form.walletId}
                    onPress={() => {
                      form.setWalletId(wallet.id);
                      close();
                    }}
                  />
                ))}
              </ScrollView>
            )}
          </Dropdown>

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

          <BalanceChoice
            value={form.balanceMode}
            onChange={form.setBalanceMode}
            adjustmentName="CSV import"
          />
        </View>
      </Section>

    </>
  );
}
