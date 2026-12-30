import { accentNames, accents, isAccentName } from "../tokens/accents";
import { darkColors, lightColors } from "../tokens/semantic-colors";

/** How far apart two colors are, from 1 to 21, as WCAG measures it. */
function contrast(first: string, second: string) {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const value = parseInt(hex.slice(at, at + 2), 16) / 255;

      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);

  return (light! + 0.05) / (dark! + 0.05);
}

describe("accents", () => {
  it.each(accentNames)("%s stays readable in both themes", (name) => {
    for (const [mode, base] of [
      ["light", lightColors],
      ["dark", darkColors],
    ] as const) {
      const colors = accents[name][mode];

      expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(3);
      expect(contrast(colors.primaryText, base.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(colors.primaryStrong, base.surface)).toBeGreaterThanOrEqual(4.5);
      // A selected filter chip in light mode.
      if (mode === "light") {
        expect(contrast(colors.onPrimary, colors.primaryPressed)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("knows its own names", () => {
    expect(isAccentName("purple")).toBe(true);
    expect(isAccentName("teal")).toBe(false);
    expect(isAccentName(null)).toBe(false);
  });
});
