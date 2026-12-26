export type DonutSegment = {
  value: number;
  color: string;
};

/**
 * Where each segment's arc starts and how long it is, along a ring of the given
 * circumference. `gap` is left empty between neighbours. Segments without a
 * positive value are left out.
 */
export function getDonutArcs(
  segments: readonly DonutSegment[],
  circumference: number,
  gap = 0,
) {
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);
  // A single segment is a whole ring, with nothing to separate it from.
  const space = visible.length > 1 ? gap : 0;
  let start = 0;

  return visible.map(({ value, color }) => {
    const share = (value / total) * circumference;
    // A tiny share still shows as a sliver.
    const arc = { color, start, length: Math.max(share - space, 1) };
    start += share;

    return arc;
  });
}
