import { WALLET_BRANDS } from "../../data/wallet-brands";
import { WALLET_COLORS } from "../../data/wallet-appearance";
import { getReadableTextColor } from "../readable-text-color";

describe("getReadableTextColor", () => {
  it("uses dark text on very light colors", () => {
    expect(getReadableTextColor("#00E5D4")).toBe("#0B100D");
    expect(getReadableTextColor("#FFFFFF")).toBe("#0B100D");
  });

  it("uses white text on dark and mid-tone colors", () => {
    expect(getReadableTextColor("#1C1C1E")).toBe("#FFFFFF");
    expect(getReadableTextColor("#007DFE")).toBe("#FFFFFF");
    expect(getReadableTextColor("#EA5F00")).toBe("#FFFFFF");
  });

  it("keeps white text on every preset wallet color", () => {
    for (const color of WALLET_COLORS) {
      expect(getReadableTextColor(color.value)).toBe("#FFFFFF");
    }
  });

  it("keeps white text on every brand color", () => {
    for (const brand of WALLET_BRANDS) {
      expect(getReadableTextColor(brand.color)).toBe("#FFFFFF");
    }
  });

  it("falls back to white for anything that is not a #RRGGBB color", () => {
    expect(getReadableTextColor("red")).toBe("#FFFFFF");
    expect(getReadableTextColor("#FFF")).toBe("#FFFFFF");
  });
});
