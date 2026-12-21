const WHITE = "#FFFFFF";
const DARK = "#0B100D";

/** Below this contrast ratio white text is too hard to read. */
const MIN_WHITE_CONTRAST = 3;

function channel(value: number) {
  const v = value / 255;

  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function luminance(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * White for most card colors, dark for very light ones (such as GoTyme's
 * cyan) where white text would be unreadable. Expects "#RRGGBB".
 */
export function getReadableTextColor(background: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(background)) return WHITE;

  const whiteContrast = 1.05 / (luminance(background) + 0.05);

  return whiteContrast < MIN_WHITE_CONTRAST ? DARK : WHITE;
}
