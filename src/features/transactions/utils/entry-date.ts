export type DateChoice =
  | { kind: "today" }
  | { kind: "yesterday" }
  | { kind: "picked"; day: Date };

/**
 * The timestamp to store: the chosen calendar day at the current time of day,
 * so entries made on the same day stay in the order they were added.
 */
export function resolveEntryDate(choice: DateChoice, now = new Date()): number {
  const result = new Date(now);

  if (choice.kind === "yesterday") {
    result.setDate(result.getDate() - 1);
  } else if (choice.kind === "picked") {
    result.setFullYear(
      choice.day.getFullYear(),
      choice.day.getMonth(),
      choice.day.getDate(),
    );
  }

  return result.getTime();
}
