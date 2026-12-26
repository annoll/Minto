import { getDonutArcs } from "../donut-segments";

describe("getDonutArcs", () => {
  it("splits the ring by share, leaving a gap between neighbours", () => {
    expect(
      getDonutArcs(
        [
          { value: 3, color: "a" },
          { value: 0, color: "b" },
          { value: 1, color: "c" },
        ],
        100,
        2,
      ),
    ).toEqual([
      { color: "a", start: 0, length: 73 },
      { color: "c", start: 75, length: 23 },
    ]);
  });

  it("draws one segment as a whole ring and nothing for no values", () => {
    expect(getDonutArcs([{ value: 5, color: "a" }], 100, 2)).toEqual([
      { color: "a", start: 0, length: 100 },
    ]);
    expect(getDonutArcs([], 100, 2)).toEqual([]);
  });
});
