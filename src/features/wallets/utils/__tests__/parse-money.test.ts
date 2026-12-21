import { parseMoneyToCentavos } from "../parse-money";

describe("parseMoneyToCentavos", () => {
  it("treats an empty field as zero", () => {
    expect(parseMoneyToCentavos("")).toBe(0);
    expect(parseMoneyToCentavos("   ")).toBe(0);
    expect(parseMoneyToCentavos(".")).toBe(0);
  });

  it("parses whole pesos", () => {
    expect(parseMoneyToCentavos("1500")).toBe(150000);
    expect(parseMoneyToCentavos("0")).toBe(0);
  });

  it("parses one and two decimal places without float errors", () => {
    expect(parseMoneyToCentavos("1500.5")).toBe(150050);
    expect(parseMoneyToCentavos("1500.50")).toBe(150050);
    expect(parseMoneyToCentavos("0.07")).toBe(7);
    expect(parseMoneyToCentavos("19.99")).toBe(1999);
    expect(parseMoneyToCentavos("1.15")).toBe(115);
  });

  it("accepts a trailing dot and a leading dot", () => {
    expect(parseMoneyToCentavos("12.")).toBe(1200);
    expect(parseMoneyToCentavos(".5")).toBe(50);
  });

  it("ignores thousands separators", () => {
    expect(parseMoneyToCentavos("1,250.75")).toBe(125075);
  });

  it("rejects invalid input", () => {
    expect(parseMoneyToCentavos("abc")).toBeNull();
    expect(parseMoneyToCentavos("-5")).toBeNull();
    expect(parseMoneyToCentavos("1.234")).toBeNull();
    expect(parseMoneyToCentavos("1.2.3")).toBeNull();
  });

  it("rejects amounts that are too large to store safely", () => {
    expect(parseMoneyToCentavos("1000000000000")).toBeNull();
    expect(parseMoneyToCentavos("999999999999.99")).toBe(99999999999999);
  });
});
