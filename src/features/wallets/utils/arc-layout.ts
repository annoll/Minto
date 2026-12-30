// Layout math for cards on an arc, used by the transfer wheel.
// Tune the look of the arc by changing the constants below.
//
// Functions marked "worklet" run on the UI thread, so keep them free of
// anything except plain math and the constants in this file.

export const CARD_WIDTH = 88;
export const CARD_HEIGHT = 56;

/** Radius of the arc the cards sit on. */
export const ARC_RADIUS = 170;
/** Angle between two neighbouring cards. */
export const ARC_STEP_DEGREES = 22;

export const ARC_WIDTH = 140;
export const ARC_HEIGHT = 340;

/**
 * Where the highest visible card starts, measured from the top of the arc:
 * two steps above the center, where a card is drawn at 74% size. Content beside
 * the arc can use it to line up with the cards.
 */
export const ARC_TOP_INSET = Math.round(
  ARC_HEIGHT / 2 -
    ARC_RADIUS * Math.sin((2 * ARC_STEP_DEGREES * Math.PI) / 180) -
    (CARD_HEIGHT * 0.74) / 2,
);

/**
 * How far the arc is moved down on the Wallets screen. Without it, the cards
 * above the center reach into the screen header while scrolling.
 */
export const ARC_DROP = 28;

/** Vertical distance between neighbouring cards, and the drag per card. */
export const ARC_ITEM_SPACING =
  ARC_RADIUS * Math.sin((ARC_STEP_DEGREES * Math.PI) / 180);

/** How far ahead a flick is projected when choosing where to settle. */
const INERTIA_SECONDS = 0.12;

function interpolateClamped(
  value: number,
  inputs: readonly number[],
  outputs: readonly number[],
) {
  "worklet";

  if (value <= inputs[0]) return outputs[0];

  for (let i = 1; i < inputs.length; i++) {
    if (value <= inputs[i]) {
      const progress = (value - inputs[i - 1]) / (inputs[i] - inputs[i - 1]);
      return outputs[i - 1] + progress * (outputs[i] - outputs[i - 1]);
    }
  }

  return outputs[outputs.length - 1];
}

/**
 * Where a card sits on the arc. `offset` is the card's index minus the
 * current (fractional) position, so 0 is the selected card, positive offsets
 * are below it and negative offsets are above it.
 */
export function getArcPlacement(offset: number) {
  "worklet";

  const angle = (offset * ARC_STEP_DEGREES * Math.PI) / 180;
  const distance = Math.abs(offset);

  return {
    x: ARC_RADIUS * (1 - Math.cos(angle)),
    y: ARC_RADIUS * Math.sin(angle),
    rotate: -offset * ARC_STEP_DEGREES * 0.45,
    scale: interpolateClamped(distance, [0, 1, 2, 3], [1, 0.86, 0.74, 0.6]),
    opacity: interpolateClamped(distance, [0, 1, 2, 3], [1, 0.9, 0.6, 0]),
  };
}

export function clampIndex(value: number, lastIndex: number) {
  "worklet";

  return Math.min(Math.max(value, 0), Math.max(lastIndex, 0));
}

/** The card to settle on after a drag ends, taking a flick into account. */
export function getSettleIndex(
  position: number,
  velocityY: number,
  lastIndex: number,
) {
  "worklet";

  const projected = position - (velocityY * INERTIA_SECONDS) / ARC_ITEM_SPACING;

  return clampIndex(Math.round(projected), lastIndex);
}
