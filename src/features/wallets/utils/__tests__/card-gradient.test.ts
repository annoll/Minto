import { mixColors } from "../card-gradient";

describe("mixColors", () => {
  it("blends by the given amount", () => {
    expect(mixColors("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(mixColors("#16A36A", "#FFFFFF", 0)).toBe("#16A36A");
  });

  it("leaves a color it can't read as it is", () => {
    expect(mixColors("green", "#FFFFFF", 0.5)).toBe("green");
  });
});
