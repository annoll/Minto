import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Text } from "@/components/ui/text";
import { useImport } from "../hooks/use-import";
import { isMintoCsv } from "../utils/restore-plan";
import { DataScreen } from "./data-screen";
import { ImportOptions } from "./import-options";
import { ImportPreview } from "./import-preview";
import { Notice, Section, SummaryList } from "./parts";

type ImportViewProps = { onBack: () => void; onImported: () => void };

export function ImportView({ onBack, onImported }: ImportViewProps) {
  const form = useImport(onImported);
  const count = form.entries.length;

  const error = form.error ? (
    <Text accessibilityRole="alert" className="text-sm text-expense">
      {form.error}
    </Text>
  ) : null;

  return (
    <DataScreen
      title="Import CSV"
      onBack={onBack}
      footer={
        form.file ? (
          <>
            {error}
            <Button
              title={
                count === 0
                  ? "Nothing to import"
                  : `Import ${count} ${count === 1 ? "transaction" : "transactions"}`
              }
              size="lg"
              className="rounded-2xl"
              loading={form.busy === "import"}
              disabled={count === 0 || form.busy !== null}
              onPress={form.importEntries}
            />
          </>
        ) : null
      }
    >
      {form.file ? (
        <>
          <Section title="File">
            <SummaryList
              rows={[
                { label: "Name", value: form.file.name },
                { label: "Rows", value: String(form.file.rows.length) },
              ]}
            />
            <Button
              title="Choose another file"
              variant="ghost"
              loading={form.busy === "choose"}
              disabled={form.busy !== null}
              onPress={form.choose}
            />
          </Section>

          {isMintoCsv(form.file.header) ? (
            <Notice>
              Minto made this file. Restore Minto CSV also brings back transfers and
              adjustments.
            </Notice>
          ) : null}

          <ImportOptions form={form} />

          {form.isMapped ? (
            <ImportPreview form={form} />
          ) : (
            <Notice>Match the Date and Amount columns to see a preview.</Notice>
          )}
        </>
      ) : (
        <>
          {error}
          <EmptyState
            icon="document-text-outline"
            title="Choose a CSV file"
            description="From a bank, e-wallet or another app. It needs a header row, with a date and an amount column."
            actionLabel={form.busy === "choose" ? "Opening…" : "Choose file"}
            onAction={form.choose}
          />
        </>
      )}
    </DataScreen>
  );
}
