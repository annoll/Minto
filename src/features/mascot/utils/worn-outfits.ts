import { OUTFITS, type Outfit, type OutfitSlot } from "../data/outfits";

/** The chosen outfit's id in each slot. */
export type Wearing = Partial<Record<OutfitSlot, string>>;

// From the top down: boots go over a cape, and a scarf over a shirt.
const DRAW_ORDER: readonly OutfitSlot[] = ["head", "face", "feet", "neck", "clothes"];

/** The outfits being worn, the topmost first. Unknown ids are dropped. */
export function getWornOutfits(wearing: Wearing): Outfit[] {
  return DRAW_ORDER.flatMap((slot) =>
    OUTFITS.filter((outfit) => outfit.slot === slot && outfit.id === wearing[slot]),
  );
}
