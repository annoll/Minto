import { applyKeypadKey, formatTypedAmount, type KeypadKey } from "../keypad-input";

const type = (keys: KeypadKey[], start = "") => keys.reduce(applyKeypadKey, start);

describe("applyKeypadKey", () => {
  it("builds a decimal amount", () => {
    expect(type(["1", "2", "5", "0", ".", "5"])).toBe("1250.5");
  });

  it("starts a decimal with 0 and allows only one point", () => {
    expect(type(["."])).toBe("0.");
    expect(type([".", "."], "12")).toBe("12.");
    expect(type(["."], "1.5")).toBe("1.5");
  });

  it("stops at two decimal places", () => {
    expect(type(["9"], "1.25")).toBe("1.25");
  });

  it("has no leading zeros", () => {
    expect(type(["0", "0"])).toBe("0");
    expect(type(["0", "7"])).toBe("7");
  });

  it("limits the whole digits but still takes decimals", () => {
    const max = "9".repeat(12);

    expect(type(["1"], max)).toBe(max);
    expect(type([".", "5"], max)).toBe(`${max}.5`);
  });

  it("deletes one character or everything", () => {
    expect(type(["backspace"], "12.")).toBe("12");
    expect(type(["backspace"])).toBe("");
    expect(type(["clear"], "1250.50")).toBe("");
  });
});

describe("formatTypedAmount", () => {
  it("groups thousands and keeps a half-typed decimal", () => {
    expect(formatTypedAmount("")).toBe("0");
    expect(formatTypedAmount("1250")).toBe("1,250");
    expect(formatTypedAmount("1250.")).toBe("1,250.");
    expect(formatTypedAmount("1250.50")).toBe("1,250.50");
  });
});
