import { calculateSettlement, getNetAmounts, getScheduleTotals } from "../amounts";
import {
  buildCustomSchedule,
  buildEqualSchedule,
  getTotalInterest,
  splitEqually,
} from "../schedule";
import { getMonthlySchedule, getStatementSchedule } from "../schedule-dates";

const at = (year: number, month: number, day: number) => new Date(year, month - 1, day);
const show = (date: number | Date | null) =>
  date === null ? null : new Date(date).toLocaleDateString("en-CA");
const dates = getMonthlySchedule(at(2027, 1, 15), 3);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const none = { type: "none" as const };

describe("splitting an amount", () => {
  it("gives the last payment what doesn't divide", () => {
    expect(splitEqually(10000, 3)).toEqual([3333, 3333, 3334]);
    expect(splitEqually(2, 3)).toEqual([0, 0, 2]);
    expect(splitEqually(500, 1)).toEqual([500]);
  });

  it.each([1, 99, 100001, 999999999])("keeps every centavo of %i", (total) => {
    expect(sum(splitEqually(total, total < 24 ? 1 : 24))).toBe(total);
  });
});

describe("interest", () => {
  it("handles none, fixed, monthly and annual rates", () => {
    expect(getTotalInterest(1200000, 12, none)).toBe(0);
    expect(getTotalInterest(1200000, 12, { type: "fixed", amount: 5000 })).toBe(5000);
    // 1% a month on 12,000 for 12 months.
    expect(getTotalInterest(1200000, 12, { type: "rate", basisPoints: 100, basis: "monthly" })).toBe(144000);
    expect(getTotalInterest(1200000, 6, { type: "rate", basisPoints: 1200, basis: "annual" })).toBe(72000);
    // 0.99% a month on 100.01 rounds once.
    expect(getTotalInterest(10001, 3, { type: "rate", basisPoints: 99, basis: "monthly" })).toBe(297);
  });

  it.each([
    { type: "fixed" as const, amount: -1 },
    { type: "fixed" as const, amount: 1.5 },
    { type: "rate" as const, basisPoints: -5, basis: "monthly" as const },
  ])("refuses %j", (interest) => {
    expect(() => getTotalInterest(1000, 3, interest)).toThrow("valid");
  });
});

describe("equal schedule", () => {
  it("splits principal and interest, with the fee on the first payment", () => {
    const { items, upfrontFee } = buildEqualSchedule({
      principal: 10000,
      interest: { type: "fixed", amount: 100 },
      dates,
      processingFee: 500,
    });

    expect(items.map((item) => item.principalAmount)).toEqual([3333, 3333, 3334]);
    expect(items.map((item) => item.interestAmount)).toEqual([33, 33, 34]);
    expect(items.map((item) => item.feeAmount)).toEqual([500, 0, 0]);
    expect(items.map((item) => item.number)).toEqual([1, 2, 3]);
    expect(upfrontFee).toBe(0);
  });

  it("keeps a fee charged at once apart, and can start mid-plan", () => {
    const result = buildEqualSchedule({
      principal: 9000,
      interest: none,
      dates,
      processingFee: 500,
      feeTiming: "now",
      firstNumber: 5,
    });

    expect(result.upfrontFee).toBe(500);
    expect(result.items.map((item) => [item.number, item.feeAmount])).toEqual([[5, 0], [6, 0], [7, 0]]);
  });

  it.each([
    ["no amount", { principal: 0 }],
    ["fractions of a centavo", { principal: 100.5 }],
    ["less than a centavo a month", { principal: 2 }],
    ["no dates", { dates: [] }],
    ["dates out of order", { dates: [dates[1], dates[0]] }],
    ["a negative fee", { processingFee: -1 }],
  ])("refuses %s", (_, change) => {
    expect(() => buildEqualSchedule({ principal: 10000, interest: none, dates, ...change })).toThrow();
  });
});

describe("custom schedule", () => {
  const rows = [
    { ...dates[0], principalAmount: 7000, interestAmount: 120 },
    { ...dates[1], principalAmount: 3000, feeAmount: 50 },
  ];

  it("takes the provider's amounts", () => {
    const items = buildCustomSchedule(10000, rows);

    expect(items.map((item) => [item.principalAmount, item.interestAmount, item.feeAmount])).toEqual([
      [7000, 120, 0],
      [3000, 0, 50],
    ]);
  });

  it("refuses principal that doesn't add up, empty rows and bad dates", () => {
    expect(() => buildCustomSchedule(10001, rows)).toThrow("add up");
    expect(() => buildCustomSchedule(10000, [])).toThrow("at least one");
    expect(() => buildCustomSchedule(10000, [...rows, { ...dates[2], principalAmount: 0 }])).toThrow("valid");
    expect(() =>
      buildCustomSchedule(10000, [{ billingDate: at(2027, 2, 1), dueDate: at(2027, 1, 1), principalAmount: 10000 }]),
    ).toThrow("before it is billed");
    expect(() =>
      buildCustomSchedule(10000, [{ billingDate: new Date("x"), dueDate: null, principalAmount: 10000 }]),
    ).toThrow("valid date");
  });
});

describe("dates", () => {
  const list = (items: { billingDate: Date; dueDate: Date | null }[]) =>
    items.map((item) => [show(item.billingDate), show(item.dueDate)]);

  it("follows the statement day through short months", () => {
    expect(list(getStatementSchedule({ billingDay: 31, dueDay: 20, from: at(2027, 1, 31), count: 3 }))).toEqual([
      ["2027-01-31", "2027-02-20"],
      ["2027-02-28", "2027-03-20"],
      ["2027-03-31", "2027-04-20"],
    ]);
  });

  it("starts at the next closing and may have no due day", () => {
    expect(list(getStatementSchedule({ billingDay: 5, dueDay: null, from: at(2026, 12, 6), count: 2 }))).toEqual([
      ["2027-01-05", null],
      ["2027-02-05", null],
    ]);
  });

  it("keeps its own day of the month", () => {
    expect(getMonthlySchedule(at(2028, 1, 31), 3).map((item) => show(item.dueDate))).toEqual([
      "2028-01-31",
      "2028-02-29",
      "2028-03-31",
    ]);
  });

  it("refuses bad days and counts", () => {
    expect(() => getStatementSchedule({ billingDay: 0, dueDay: null, from: at(2027, 1, 1), count: 1 })).toThrow();
    expect(() => getStatementSchedule({ billingDay: 1, dueDay: 32, from: at(2027, 1, 1), count: 1 })).toThrow();
    expect(() => getMonthlySchedule(at(2027, 1, 1), 0)).toThrow();
  });
});

describe("what is owed and early settlement", () => {
  const { items } = buildEqualSchedule({
    principal: 3000,
    interest: { type: "fixed", amount: 300 },
    dates,
  });
  // After the first billing date, before the second.
  const today = at(2027, 1, 16);

  it("owes all the principal but only billed interest", () => {
    expect(getScheduleTotals(items, today)).toEqual({
      principal: 3000,
      billedCharges: 100,
      futureInterest: 200,
      futureFees: 0,
      owed: 3100,
    });
    // The billing day itself is still open.
    expect(getScheduleTotals(items, at(2027, 1, 15)).billedCharges).toBe(0);
  });

  it("applies payments to charges first", () => {
    expect(getScheduleTotals(items, today, { 1: 600 })).toMatchObject({
      principal: 2500,
      billedCharges: 0,
      owed: 2500,
    });
  });

  it("waives future interest without assuming it is payable", () => {
    const result = calculateSettlement(items, 3100, today);

    expect(result).toMatchObject({ owed: 3100, discount: 0, extraCharge: 0 });
    expect(result.items.map((item) => item.waivedAmount)).toEqual([0, 100, 100]);
    expect(getScheduleTotals(result.items, at(2027, 12, 1), { 1: 1100, 2: 1000, 3: 1000 }).owed).toBe(0);
  });

  it("takes a discount off the last payments", () => {
    const result = calculateSettlement(items, 1900, today);

    expect(result.discount).toBe(1200);
    expect(result.items.map((item) => item.waivedAmount)).toEqual([0, 300, 1100]);
    expect(result.items.map((item) => getNetAmounts(item).principal)).toEqual([1000, 800, 0]);
  });

  it("reports what was charged on top", () => {
    expect(calculateSettlement(items, 3250, today).extraCharge).toBe(150);
  });

  it("refuses bad amounts and a paid plan", () => {
    expect(() => calculateSettlement(items, -1, today)).toThrow("valid");
    expect(() => calculateSettlement(items, 1, today, { 1: 1100, 2: 1000, 3: 1000 })).toThrow("nothing left");
  });
});
