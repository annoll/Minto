import {
  WALLET_BRANDS,
  getWalletBrand,
  isWalletBrandKey,
  matchWalletBrands,
} from "../wallet-brands";

const keys = (query: string, limit?: number) =>
  matchWalletBrands(query, limit).map((brand) => brand.value);

describe("matchWalletBrands", () => {
  it("matches names that start with the text, ignoring case and spaces", () => {
    expect(keys("gc")).toEqual(["gcash"]);
    expect(keys("GRAB")).toEqual(["grabpay"]);
    expect(keys("security b")).toEqual(["securitybank"]);
    expect(keys("  maya ")).toEqual(["maya"]);
  });

  it("lists names that start with the text before names that only contain it", () => {
    // Nothing starts with "bank", so it matches the names that contain it.
    expect(keys("ba")).toEqual(["maribank", "metrobank", "securitybank"]);
    // "ma" starts both MariBank and Maya, in list order.
    expect(keys("ma")).toEqual(["maribank", "maya"]);
  });

  it("finds brands by a word in the middle of the name", () => {
    expect(keys("bank")).toEqual(["maribank", "metrobank", "securitybank"]);
  });

  it("respects the limit", () => {
    expect(keys("bank", 1)).toEqual(["maribank"]);
  });

  it("returns nothing for a single character, blanks or no match", () => {
    expect(keys("g")).toEqual([]);
    expect(keys("   ")).toEqual([]);
    expect(keys("zzz")).toEqual([]);
  });
});

describe("brand lookups", () => {
  it("has unique keys and valid hex colors", () => {
    const keysSeen = new Set(WALLET_BRANDS.map((brand) => brand.value));

    expect(keysSeen.size).toBe(WALLET_BRANDS.length);
    for (const brand of WALLET_BRANDS) {
      expect(brand.color).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("looks brands up by key", () => {
    expect(getWalletBrand("gotyme")?.color).toBe("#1F8A84");
    expect(getWalletBrand("nope")).toBeUndefined();
    expect(isWalletBrandKey("maya")).toBe(true);
    expect(isWalletBrandKey(null)).toBe(false);
  });
});
