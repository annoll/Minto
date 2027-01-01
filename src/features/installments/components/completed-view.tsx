import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import { usePlans } from "../hooks/use-plans";
import { Screen } from "./parts";
import { PlanCard } from "./plan-card";

/** Plans paid off, settled early or cancelled, with everything they recorded. */
export function CompletedView({ onBack, onSelect }: { onBack: () => void; onSelect: (id: string) => void }) {
  const { plans, error } = usePlans();
  const done = plans?.filter((plan) => plan.summary.state !== "active");

  return (
    <Screen title="Completed" onBack={onBack}>
      {error ? (
        <EmptyState title="Couldn't load installments" description={error} />
      ) : !done ? (
        <LoadingState />
      ) : done.length === 0 ? (
        <EmptyState
          plain
          icon="archive-outline"
          title="Nothing here yet"
          description="Finished and cancelled installments are kept here."
        />
      ) : (
        done.map((plan) => <PlanCard key={plan.id} plan={plan} onPress={() => onSelect(plan.id)} />)
      )}
    </Screen>
  );
}
