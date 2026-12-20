import { formatCentavos, splitCentavos } from "../format-centavos";

describe("formatCentavos", () => {
  test.each([
    [842075, "₱8,420.75"],
    [0, "₱0.00"],
    [5, "₱0.05"],
    [100, "₱1.00"],
    [99999, "₱999.99"],
    [100000, "₱1,000.00"],
    [123456789, "₱1,234,567.89"],
    [-150050, "-₱1,500.50"],
    [-5, "-₱0.05"],
  ])("formats %p as %p", (amount, expected) => {
    expect(formatCentavos(amount)).toBe(expected);
  });
});

describe("splitCentavos", () => {
  test("splits into sign, grouped whole pesos and two-digit centavos", () => {
    expect(splitCentavos(842075)).toEqual({
      sign: "",
      whole: "8,420",
      cents: "75",
    });
  });

  test("keeps the sign for negative amounts", () => {
    expect(splitCentavos(-100)).toEqual({ sign: "-", whole: "1", cents: "00" });
  });
});
