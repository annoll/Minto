import { parseDayOfMonth } from "../parse-day-of-month";

describe("parseDayOfMonth", () => {
  it("treats an empty field as not set", () => {
    expect(parseDayOfMonth("")).toBeNull();
    expect(parseDayOfMonth("  ")).toBeNull();
  });

  it("accepts days 1 to 31", () => {
    expect(parseDayOfMonth("1")).toBe(1);
    expect(parseDayOfMonth("15")).toBe(15);
    expect(parseDayOfMonth("31")).toBe(31);
    expect(parseDayOfMonth("07")).toBe(7);
  });

  it("rejects anything else", () => {
    expect(parseDayOfMonth("0")).toBeUndefined();
    expect(parseDayOfMonth("32")).toBeUndefined();
    expect(parseDayOfMonth("-3")).toBeUndefined();
    expect(parseDayOfMonth("1.5")).toBeUndefined();
    expect(parseDayOfMonth("abc")).toBeUndefined();
    expect(parseDayOfMonth("100")).toBeUndefined();
  });
});
