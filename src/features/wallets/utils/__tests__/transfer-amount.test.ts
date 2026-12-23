import { checkTransferAmount } from "../transfer-amount";

describe("checkTransferAmount", () => {
  it("accepts an amount up to the whole balance, in centavos", () => {
    expect(checkTransferAmount("250.5", 100000)).toEqual({ amount: 25050 });
    expect(checkTransferAmount("1000", 100000)).toEqual({ amount: 100000 });
  });

  it("stays quiet while nothing has been entered", () => {
    expect(checkTransferAmount("", 100000)).toEqual({ amount: null });
    expect(checkTransferAmount("0.", 100000)).toEqual({ amount: null });
  });

  it("blocks more than the balance", () => {
    expect(checkTransferAmount("1000.01", 100000)).toEqual({
      amount: null,
      error: "Only ₱1,000.00 available.",
    });
  });

  it("blocks paying a card more than is owed", () => {
    expect(checkTransferAmount("500", 100000, 50000)).toEqual({ amount: 50000 });
    expect(checkTransferAmount("500.01", 100000, 50000)).toEqual({
      amount: null,
      error: "Only ₱500.00 is owed.",
    });
  });
});
