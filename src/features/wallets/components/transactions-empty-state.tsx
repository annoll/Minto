import { EmptyState } from "@/components/ui";

/**
 * Stands where the transaction history will go. Transaction history isn't
 * built yet, so this is always shown.
 */
export function TransactionsEmptyState() {
  return (
    <EmptyState
      compact
      icon="newspaper"
      title="No transactions yet"
      description="Your transaction history will show up here."
    />
  );
}
