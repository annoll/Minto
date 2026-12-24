/**
 * The timestamp to store: the chosen calendar day (null means today) at the
 * current time of day, so entries made on the same day stay in the order they
 * were added.
 */
export function resolveEntryDate(day: Date | null, now = new Date()): number {
  const result = new Date(now);

  if (day) result.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());

  return result.getTime();
}
