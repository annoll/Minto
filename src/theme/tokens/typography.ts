export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
  "5xl": 44,
  "6xl": 56,
  "7xl": 68,
} as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

export const lineHeight = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 28,
  xl: 32,
  "2xl": 36,
  "3xl": 44,
  "4xl": 52,
  "5xl": 56,
  "6xl": 64,
  "7xl": 76,
} as const;

export const typography = {
  display: {
    fontSize: fontSize["5xl"],
    lineHeight: lineHeight["5xl"],
    fontWeight: fontWeight.bold,
  },
  heading1: {
    fontSize: fontSize["3xl"],
    lineHeight: lineHeight["3xl"],
    fontWeight: fontWeight.bold,
  },
  heading2: {
    fontSize: fontSize["2xl"],
    lineHeight: lineHeight["2xl"],
    fontWeight: fontWeight.semibold,
  },
  heading3: {
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
  },
  body: {
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    fontWeight: fontWeight.regular,
  },
  bodySmall: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.regular,
  },
  label: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
  },
} as const;

/**
 * Rubik ships one font file per weight, and Android only picks the right file
 * when each weight is its own font family. These names must match the keys
 * loaded with `useFonts` in `src/app/_layout.tsx`.
 */
export const fontFamily = {
  regular: "Rubik_400Regular",
  medium: "Rubik_500Medium",
  semibold: "Rubik_600SemiBold",
  bold: "Rubik_700Bold",
} as const;

/** Picks the Rubik family for a `fontWeight` value such as "600" or "bold". */
export function getFontFamily(weight?: string | number | null): string {
  const value = Number(weight === "bold" ? 700 : weight === "normal" ? 400 : weight);

  if (!Number.isFinite(value) || value <= 0) return fontFamily.regular;
  if (value >= 700) return fontFamily.bold;
  if (value >= 600) return fontFamily.semibold;
  if (value >= 500) return fontFamily.medium;

  return fontFamily.regular;
}

const WEIGHT_CLASSES: readonly (readonly [string, number])[] = [
  ["font-bold", 700],
  ["font-semibold", 600],
  ["font-medium", 500],
  ["font-normal", 400],
];

/** Reads a Tailwind weight class (for example `font-semibold`) from a className. */
export function getWeightFromClassName(className?: string | null): number | undefined {
  if (!className) return undefined;

  const classes = className.split(/\s+/);

  return WEIGHT_CLASSES.find(([name]) => classes.includes(name))?.[1];
}
