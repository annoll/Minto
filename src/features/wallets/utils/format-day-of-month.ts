/** 1 becomes "1st", 12 becomes "12th", 23 becomes "23rd". */
export function formatDayOfMonth(day: number): string {
  const lastTwo = day % 100;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13
      ? "th"
      : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[day % 10] ?? "th";

  return `${day}${suffix}`;
}
