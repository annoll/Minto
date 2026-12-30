import { EmptyState } from "@/components/ui";

/** Shown where there are no transactions to list. */
export function TransactionsEmptyState() {
  return (
    <EmptyState
      compact
      plain
      icon="newspaper-outline"
      title="No transactions yet"
      description="Your transaction history will show up here."
    />
  );
}
