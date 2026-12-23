import { checkNewBalance } from "../adjust-balance";

describe("checkNewBalance", () => {
  it("accepts a different amount, including zero", () => {
    expect(checkNewBalance("1,250.50", 100000)).toEqual({ balance: 125050 });
    expect(checkNewBalance("0", 100000)).toEqual({ balance: 0 });
  });

  it("stays quiet when there is nothing to save", () => {
    expect(checkNewBalance("", 100000)).toEqual({ balance: null });
    expect(checkNewBalance(".", 100000)).toEqual({ balance: null });
    expect(checkNewBalance("1000", 100000)).toEqual({ balance: null });
  });

  it("rejects something that isn't an amount", () => {
    expect(checkNewBalance("abc", 0)).toEqual({
      balance: null,
      error: "Enter a valid amount.",
    });
  });
});
