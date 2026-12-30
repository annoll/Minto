/** Blends two "#RRGGBB" colors; `amount` is how much of `other` goes in. */
export function mixColors(color: string, other: string, amount: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(color) || !/^#[0-9a-fA-F]{6}$/.test(other)) return color;

  const channels = [1, 3, 5].map((start) => {
    const from = parseInt(color.slice(start, start + 2), 16);
    const to = parseInt(other.slice(start, start + 2), 16);

    return Math.round(from + (to - from) * amount)
      .toString(16)
      .padStart(2, "0");
  });

  return `#${channels.join("")}`.toUpperCase();
}
