/** Lowercases and drops accents, so "cafe" finds "Café". */
function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

type SearchTarget = {
  /** Text to look inside. */
  texts: readonly (string | null | undefined)[];
  /** Integer centavos that typed numbers are compared with. */
  amount?: number;
};

/**
 * Whether every word of `query` is found. A number such as "250" or "₱1,250.5"
 * also matches an amount that starts with it. An empty query matches all.
 */
export function matchesSearch(query: string, { texts, amount }: SearchTarget) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  const haystack = texts.filter(Boolean).map((text) => normalize(text!));
  const money = amount === undefined ? null : (Math.abs(amount) / 100).toFixed(2);

  return words.every((word) => {
    if (haystack.some((text) => text.includes(word))) return true;

    const number = word.replace(/[₱,]/g, "");
    return money !== null && /^\d+(\.\d{0,2})?$/.test(number) && money.startsWith(number);
  });
}
