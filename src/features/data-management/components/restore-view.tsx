import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Text } from "@/components/ui/text";
import { formatDate } from "@/lib/utils";
import { useRestore } from "../hooks/use-restore";
import { BackupSheet } from "./backup-sheet";
import { DataScreen } from "./data-screen";
import { Notice, Section, SummaryList } from "./parts";

type RestoreViewProps = { onBack: () => void; onRestored: () => void };

export function RestoreView({ onBack, onRestored }: RestoreViewProps) {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const { busy, chosen, error, choose, confirmRestore } = useRestore(onRestored);
  const summary = chosen?.backup.summary;

  return (
    <DataScreen
      title="Restore"
      onBack={onBack}
      footer={
        chosen ? (
          <Button
            title="Replace my data"
            variant="danger"
            size="lg"
            className="rounded-2xl"
            loading={busy === "restore"}
            disabled={busy !== null}
            onPress={confirmRestore}
          />
        ) : null
      }
    >
      {error ? (
        <Text accessibilityRole="alert" className="text-sm text-expense">
          {error}
        </Text>
      ) : null}

      {chosen && summary ? (
        <>
          <Section title="In this backup">
            <SummaryList
              rows={[
                { label: "File", value: chosen.name },
                { label: "Wallets", value: String(summary.wallets) },
                { label: "Transactions", value: String(summary.transactions) },
                { label: "Budgets", value: String(summary.budgets) },
                { label: "Goals", value: String(summary.goals) },
                { label: "Your categories", value: String(summary.categories) },
                {
                  label: "Last transaction",
                  value: summary.latest === null ? "None" : formatDate(summary.latest),
                },
              ]}
            />
          </Section>

          <Notice icon="warning-outline" tone="warning">
            Restoring replaces everything in Minto right now. It doesn't merge the two.
          </Notice>

          <Button
            title="Back up current data first"
            variant="secondary"
            disabled={busy !== null}
            onPress={() => setIsBackingUp(true)}
          />
          <Button
            title="Choose another file"
            variant="ghost"
            loading={busy === "choose"}
            disabled={busy !== null}
            onPress={choose}
          />
        </>
      ) : (
        <EmptyState
          icon="archive-outline"
          title="Choose a backup"
          description="Pick a Minto backup file (.db). You'll see what's in it before anything changes."
          actionLabel={busy === "choose" ? "Opening…" : "Choose file"}
          onAction={choose}
        />
      )}

      <BackupSheet visible={isBackingUp} onClose={() => setIsBackingUp(false)} />
    </DataScreen>
  );
}
