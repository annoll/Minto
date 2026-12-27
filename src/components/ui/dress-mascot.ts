/** One shape of a Lottie layer. Only a group ("gr") has a name and children. */
type Shape = { ty: string; nm?: string; it?: Shape[] };

/** Something Minto can wear: shapes to add to named groups of its rig. */
export type MascotOutfit = {
  id: string;
  parts: Readonly<Record<string, Shape[]>>;
};

type Animation = { layers: { shapes?: Shape[] }[] };

/**
 * A copy of a mascot animation with the outfits put on, so each piece moves
 * with the part it is on. Where two share a part, the first is drawn on top.
 * A part the animation doesn't have is skipped.
 */
export function dressMascot<T extends Animation>(
  animation: T,
  outfits: readonly MascotOutfit[],
): T {
  function dress(shape: Shape): Shape {
    if (shape.ty !== "gr" || !shape.it) return shape;

    const added = outfits.flatMap((outfit) => outfit.parts[shape.nm ?? ""] ?? []);

    // A Lottie group lists its shapes from the top down.
    return { ...shape, it: [...added, ...shape.it.map(dress)] };
  }

  return {
    ...animation,
    layers: animation.layers.map((layer) =>
      layer.shapes ? { ...layer, shapes: layer.shapes.map(dress) } : layer,
    ),
  };
}
