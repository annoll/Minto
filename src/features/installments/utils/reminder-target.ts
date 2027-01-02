/** Where a tapped notification leads. Completed and cancelled plans still open. */
export function getReminderTarget(
  identifier: string,
  data: Record<string, unknown> | null | undefined,
  exists: (planId: string) => boolean,
) {
  if (!identifier.startsWith("installment:")) return null;

  const planId = typeof data?.planId === "string" ? data.planId : null;
  // Reminders set by an earlier version carry no plan; the list will do.
  if (!planId) return { planId: null, missing: false };

  try {
    if (exists(planId)) return { planId, missing: false };
  } catch {}

  return { planId: null, missing: true };
}
