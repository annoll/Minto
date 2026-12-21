import {
  fontFamily,
  fontSize,
  getFontFamily,
  getWeightFromClassName,
  lineHeight,
} from "../tokens/typography";

describe("getFontFamily", () => {
  it("maps weights to the matching Rubik family", () => {
    expect(getFontFamily("400")).toBe(fontFamily.regular);
    expect(getFontFamily("500")).toBe(fontFamily.medium);
    expect(getFontFamily("600")).toBe(fontFamily.semibold);
    expect(getFontFamily("700")).toBe(fontFamily.bold);
    expect(getFontFamily(700)).toBe(fontFamily.bold);
  });

  it("understands the keyword weights", () => {
    expect(getFontFamily("normal")).toBe(fontFamily.regular);
    expect(getFontFamily("bold")).toBe(fontFamily.bold);
  });

  it("falls back to regular for missing or unknown weights", () => {
    expect(getFontFamily()).toBe(fontFamily.regular);
    expect(getFontFamily(null)).toBe(fontFamily.regular);
    expect(getFontFamily("banana")).toBe(fontFamily.regular);
  });
});

describe("getWeightFromClassName", () => {
  it("finds the weight class among other classes", () => {
    expect(getWeightFromClassName("text-sm font-semibold text-text-primary")).toBe(600);
    expect(getWeightFromClassName("font-bold")).toBe(700);
    expect(getWeightFromClassName("mt-2 font-medium")).toBe(500);
  });

  it("returns undefined when there is no weight class", () => {
    expect(getWeightFromClassName("text-sm text-text-primary")).toBeUndefined();
    expect(getWeightFromClassName(undefined)).toBeUndefined();
    expect(getWeightFromClassName("")).toBeUndefined();
  });

  it("does not match longer class names by accident", () => {
    expect(getWeightFromClassName("font-boldish")).toBeUndefined();
  });
});

describe("type scale", () => {
  it("has a line height for every font size", () => {
    expect(Object.keys(lineHeight)).toEqual(Object.keys(fontSize));
  });
});
