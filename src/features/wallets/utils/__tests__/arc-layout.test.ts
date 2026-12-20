import {
  ARC_ITEM_SPACING,
  clampIndex,
  getArcPlacement,
  getSettleIndex,
} from "../arc-layout";

describe("getArcPlacement", () => {
  test("puts the selected card at the origin, full size and fully visible", () => {
    const placement = getArcPlacement(0);

    expect(placement.x).toBeCloseTo(0);
    expect(placement.y).toBeCloseTo(0);
    expect(placement.rotate).toBeCloseTo(0);
    expect(placement.scale).toBe(1);
    expect(placement.opacity).toBe(1);
  });

  test("mirrors cards above and below the selected one", () => {
    const below = getArcPlacement(1);
    const above = getArcPlacement(-1);

    expect(below.y).toBeGreaterThan(0);
    expect(above.y).toBeCloseTo(-below.y);
    expect(above.x).toBeCloseTo(below.x);
    expect(above.rotate).toBeCloseTo(-below.rotate);
    expect(above.scale).toBeCloseTo(below.scale);
    expect(above.opacity).toBeCloseTo(below.opacity);
  });

  test("spaces neighbouring cards by the drag distance per card", () => {
    expect(getArcPlacement(1).y).toBeCloseTo(ARC_ITEM_SPACING);
  });

  test("curves cards away from the selected one", () => {
    expect(getArcPlacement(1).x).toBeGreaterThan(0);
    expect(getArcPlacement(2).x).toBeGreaterThan(getArcPlacement(1).x);
  });

  test("shrinks and fades cards the further they are from the selection", () => {
    const [d0, d1, d2, d3] = [0, 1, 2, 3].map(getArcPlacement);

    expect(d0.scale).toBeGreaterThan(d1.scale);
    expect(d1.scale).toBeGreaterThan(d2.scale);
    expect(d2.scale).toBeGreaterThan(d3.scale);
    expect(d0.opacity).toBeGreaterThan(d1.opacity);
    expect(d1.opacity).toBeGreaterThan(d2.opacity);
    expect(d3.opacity).toBe(0);
  });

  test("keeps scale and opacity steady beyond the last stop", () => {
    expect(getArcPlacement(6).scale).toBeCloseTo(getArcPlacement(3).scale);
    expect(getArcPlacement(6).opacity).toBe(0);
  });

  test("interpolates smoothly between whole offsets", () => {
    const half = getArcPlacement(0.5);

    expect(half.scale).toBeLessThan(1);
    expect(half.scale).toBeGreaterThan(getArcPlacement(1).scale);
  });
});

describe("clampIndex", () => {
  test.each([
    [-1, 3, 0],
    [0, 3, 0],
    [1.5, 3, 1.5],
    [3, 3, 3],
    [7, 3, 3],
    [2, 0, 0],
    [2, -1, 0],
  ])("clamps %p with last index %p to %p", (value, lastIndex, expected) => {
    expect(clampIndex(value, lastIndex)).toBe(expected);
  });
});

describe("getSettleIndex", () => {
  test("settles on the nearest card when released without a flick", () => {
    expect(getSettleIndex(1.4, 0, 4)).toBe(1);
    expect(getSettleIndex(1.6, 0, 4)).toBe(2);
  });

  test("moves forward after a fast upward flick", () => {
    expect(getSettleIndex(1.4, -1500, 4)).toBeGreaterThan(1);
  });

  test("moves back after a fast downward flick", () => {
    expect(getSettleIndex(2.4, 1500, 4)).toBeLessThan(2);
  });

  test("never settles outside the available cards", () => {
    expect(getSettleIndex(3.4, -8000, 4)).toBe(4);
    expect(getSettleIndex(0.4, 8000, 4)).toBe(0);
  });
});
