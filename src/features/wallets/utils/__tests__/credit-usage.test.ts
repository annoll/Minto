import { getCreditUsage } from "../credit-usage";

describe("getCreditUsage", () => {
  it("flips a negative balance into the amount used", () => {
    expect(getCreditUsage(-500000, 5000000)).toEqual({
      used: 500000,
      limit: 5000000,
      available: 4500000,
      percent: 10,
      level: "normal",
    });
  });

  it("counts a zero or positive balance as nothing used", () => {
    expect(getCreditUsage(0, 5000000).used).toBe(0);
    expect(getCreditUsage(0, 5000000).percent).toBe(0);
    expect(getCreditUsage(12000, 5000000).used).toBe(0);
    expect(getCreditUsage(12000, 5000000).available).toBe(5000000);
  });

  it("warns from 75% of the limit", () => {
    expect(getCreditUsage(-7400, 10000).level).toBe("normal");
    expect(getCreditUsage(-7500, 10000).level).toBe("warning");
    expect(getCreditUsage(-9999, 10000).level).toBe("warning");
  });

  it("is dangerous at or over the limit and caps the percent at 100", () => {
    const full = getCreditUsage(-10000, 10000);
    const over = getCreditUsage(-12500, 10000);

    expect(full).toMatchObject({ level: "danger", percent: 100, available: 0 });
    expect(over).toMatchObject({ level: "danger", percent: 100, available: -2500 });
  });

  it("has no meter without a limit", () => {
    expect(getCreditUsage(-500000, null)).toEqual({
      used: 500000,
      limit: null,
      available: null,
      percent: null,
      level: "normal",
    });
    expect(getCreditUsage(-500000, 0).percent).toBeNull();
  });
});
