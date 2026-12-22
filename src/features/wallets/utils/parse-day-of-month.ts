/**
 * Reads a day of the month typed by the user. An empty field means "not set"
 * (null). Returns undefined for anything that isn't a whole number from 1 to 31.
 */
export function parseDayOfMonth(input: string): number | null | undefined {
  const text = input.trim();

  if (text === "") return null;
  if (!/^\d{1,2}$/.test(text)) return undefined;

  const day = Number(text);

  return day >= 1 && day <= 31 ? day : undefined;
}
