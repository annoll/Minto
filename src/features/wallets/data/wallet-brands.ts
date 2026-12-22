/**
 * Brands that can be picked as a wallet logo. This file is plain data so it
 * can be used in tests; the images live in `wallet-brand-images.ts`.
 * `color` is the card color used behind the logo.
 */
export const WALLET_BRANDS = [
  { value: "atome", label: "Atome", color: "#1C1C1E" },
  { value: "bdo", label: "BDO", color: "#0033A0" },
  { value: "bpi", label: "BPI", color: "#B11116" },
  { value: "billease", label: "BillEase", color: "#1464E6" },
  { value: "cimb", label: "CIMB", color: "#D91B24" },
  { value: "gcash", label: "GCash", color: "#007DFE" },
  { value: "gotyme", label: "GoTyme", color: "#1F8A84" },
  { value: "grabpay", label: "GrabPay", color: "#00A64A" },
  { value: "maribank", label: "MariBank", color: "#EA5F00" },
  { value: "maya", label: "Maya", color: "#112432" },
  { value: "metrobank", label: "MetroBank", color: "#003B70" },
  { value: "revolut", label: "Revolut", color: "#191C1F" },
  { value: "securitybank", label: "Security Bank", color: "#004B87" },
  { value: "shopeepay", label: "ShopeePay", color: "#EE4D2D" },
  { value: "uniondigital", label: "UnionDigital", color: "#1226D6" },
] as const;

export type WalletBrand = (typeof WALLET_BRANDS)[number];
export type WalletBrandKey = WalletBrand["value"];

export function isWalletBrandKey(value: unknown): value is WalletBrandKey {
  return WALLET_BRANDS.some((brand) => brand.value === value);
}

/** Lowercase letters and digits only, so "Security Bank" and "securitybank" compare equal. */
export function normalizeBrandText(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const MIN_QUERY_LENGTH = 2;

/**
 * Brands whose name matches what the user is typing, best matches first
 * (names that start with the text, then names that contain it).
 * Needs at least 2 characters so a single letter doesn't suggest half the list.
 */
export function matchWalletBrands(query: string, limit = 4): WalletBrand[] {
  const text = normalizeBrandText(query);

  if (text.length < MIN_QUERY_LENGTH) return [];

  const starts: WalletBrand[] = [];
  const contains: WalletBrand[] = [];

  for (const brand of WALLET_BRANDS) {
    const names = [normalizeBrandText(brand.label), brand.value];

    if (names.some((name) => name.startsWith(text))) {
      starts.push(brand);
    } else if (names.some((name) => name.includes(text))) {
      contains.push(brand);
    }
  }

  return [...starts, ...contains].slice(0, limit);
}

export function getWalletBrand(value: string | null | undefined): WalletBrand | undefined {
  return WALLET_BRANDS.find((brand) => brand.value === value);
}
