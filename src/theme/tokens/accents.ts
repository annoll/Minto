import { palette } from "./colors";

/** The shades one accent needs in one theme. */
export type AccentColors = {
  /** Fills: buttons, toggles, progress. */
  primary: string;
  primaryPressed: string;
  primarySubtle: string;
  /** Text and icons on top of a `primary` fill. */
  onPrimary: string;
  /** Accent text, icons and outlines on a plain background. */
  primaryText: string;
  /** The same, where small labels need more contrast. */
  primaryStrong: string;
  primaryGradientStart: string;
  primaryGradientEnd: string;
};

type Shades = {
  light: string;
  soft: string;
  subtleLight: string;
  subtleDark: string;
};

/** A dark theme uses one bright shade for fills and text alike. */
function darkAccent(
  { light, soft, subtleDark }: Shades,
  gradient: readonly [string, string],
): AccentColors {
  return {
    primary: light,
    primaryPressed: soft,
    primarySubtle: subtleDark,
    onPrimary: palette.neutral[950],
    primaryText: light,
    primaryStrong: light,
    primaryGradientStart: gradient[0],
    primaryGradientEnd: gradient[1],
  };
}

function accent(
  label: string,
  light: {
    fill: string;
    pressed: string;
    on: string;
    text: string;
    strong: string;
  },
  dark: Shades,
  gradient: readonly [string, string],
) {
  return {
    label,
    light: {
      primary: light.fill,
      primaryPressed: light.pressed,
      primarySubtle: dark.subtleLight,
      onPrimary: light.on,
      primaryText: light.text,
      primaryStrong: light.strong,
      primaryGradientStart: gradient[0],
      primaryGradientEnd: gradient[1],
    } satisfies AccentColors,
    dark: darkAccent(dark, gradient),
  };
}

const white = palette.neutral[0];
// Bright fills are unreadable under white text.
const ink = palette.neutral[900];

export const accents = {
  blue: accent(
    "Blue",
    { fill: "#2563EB", pressed: "#1D4ED8", on: white, text: "#2563EB", strong: "#1D4ED8" },
    { light: "#60A5FA", soft: "#93C5FD", subtleLight: "#EFF6FF", subtleDark: "#172554" },
    ["#93C5FD", "#2563EB"],
  ),
  cyan: accent(
    "Cyan",
    { fill: "#06B6D4", pressed: "#0891B2", on: ink, text: "#0E7490", strong: "#155E75" },
    { light: "#22D3EE", soft: "#67E8F9", subtleLight: "#ECFEFF", subtleDark: "#083344" },
    ["#67E8F9", "#0891B2"],
  ),
  green: accent(
    "Green",
    {
      fill: palette.green[500],
      pressed: palette.green[600],
      on: white,
      text: palette.green[500],
      strong: palette.green[700],
    },
    {
      light: palette.green[400],
      soft: palette.green[300],
      subtleLight: palette.green[50],
      subtleDark: palette.green[900],
    },
    [palette.green[300], palette.green[600]],
  ),
  lime: accent(
    "Lime",
    { fill: "#84CC16", pressed: "#65A30D", on: ink, text: "#4D7C0F", strong: "#3F6212" },
    { light: "#A3E635", soft: "#BEF264", subtleLight: "#F7FEE7", subtleDark: "#1A2E05" },
    ["#BEF264", "#65A30D"],
  ),
  yellow: accent(
    "Yellow",
    { fill: "#FACC15", pressed: "#EAB308", on: ink, text: "#A16207", strong: "#854D0E" },
    { light: "#FACC15", soft: "#FDE047", subtleLight: "#FEFCE8", subtleDark: "#422006" },
    ["#FDE047", "#CA8A04"],
  ),
  orange: accent(
    "Orange",
    { fill: "#F97316", pressed: "#EA580C", on: ink, text: "#C2410C", strong: "#9A3412" },
    { light: "#FB923C", soft: "#FDBA74", subtleLight: "#FFF7ED", subtleDark: "#431407" },
    ["#FDBA74", "#EA580C"],
  ),
  pink: accent(
    "Pink",
    { fill: "#DB2777", pressed: "#BE185D", on: white, text: "#DB2777", strong: "#BE185D" },
    { light: "#F472B6", soft: "#F9A8D4", subtleLight: "#FDF2F8", subtleDark: "#500724" },
    ["#F9A8D4", "#DB2777"],
  ),
  magenta: accent(
    "Magenta",
    { fill: "#C026D3", pressed: "#A21CAF", on: white, text: "#C026D3", strong: "#A21CAF" },
    { light: "#E879F9", soft: "#F0ABFC", subtleLight: "#FDF4FF", subtleDark: "#4A044E" },
    ["#F0ABFC", "#C026D3"],
  ),
  purple: accent(
    "Purple",
    { fill: "#7C3AED", pressed: "#6D28D9", on: white, text: "#7C3AED", strong: "#6D28D9" },
    { light: "#A78BFA", soft: "#C4B5FD", subtleLight: "#F5F3FF", subtleDark: "#2E1065" },
    ["#C4B5FD", "#7C3AED"],
  ),
};

export type AccentName = keyof typeof accents;

export const DEFAULT_ACCENT: AccentName = "green";

export const accentNames = Object.keys(accents) as AccentName[];

export function isAccentName(value: unknown): value is AccentName {
  return accentNames.includes(value as AccentName);
}
