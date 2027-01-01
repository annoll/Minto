import { buildDraft, type FormValues } from "../form";
import { buildOverview, summarizePlan } from "../plan-summary";
import { buildReminders, DEFAULT_REMINDERS } from "../reminders";

const card = { billingDay: 5, dueDay: 25 };
const today = new Date(2027, 0, 10, 12);
const values: FormValues = {
  kind: "new", source: "record", linkedAmount: 0, price: "12,000", downPayment: "3000",
  purchaseDate: today.getTime(), months: "3", paidMonths: "0", remaining: "", billing: "statement",
  firstDate: null, interest: "monthly", interestValue: "1.5", fee: "100", feeTiming: "first",
  schedule: "equal", rows: null,
};
const day = (time: number | null) => new Date(time!).toDateString();

describe("the add form", () => {
  it("finances the price less the down payment, with a flat monthly rate", () => {
    const draft = buildDraft(values, card, today);

    expect(draft).toMatchObject({ principal: 900000, downPayment: 300000, billingMode: "statement" });
    expect(draft.items.map((item) => item.interestAmount)).toEqual([13500, 13500, 13500]);
    expect(draft.items[0].feeAmount).toBe(10000);
    expect(day(draft.items[0].billingDate)).toBe(new Date(2027, 1, 5).toDateString());
    expect(day(draft.items[0].dueDate)).toBe(new Date(2027, 1, 25).toDateString());
  });

  it("numbers an existing plan after what was paid, on its own dates without a billing day", () => {
    const draft = buildDraft(
      { ...values, kind: "existing", remaining: "5000", months: "2", paidMonths: "4", interest: "none" },
      { billingDay: null, dueDay: null },
      today,
    );

    expect(draft).toMatchObject({ totalMonths: 6, billingMode: "own_dates", upfrontFee: 0 });
    expect(draft.items.map((item) => item.number)).toEqual([5, 6]);
  });

  it("takes custom payments only when their principal adds up", () => {
    const row = (principal: string, month: number) => ({
      billingDate: new Date(2027, month, 5).getTime(), dueDate: null, principal, interest: "", fee: "",
    });
    const custom = { ...values, schedule: "custom" as const, rows: [row("5000", 1), row("2000", 2), row("2000", 3)] };

    expect(buildDraft(custom, card, today).interest).toEqual({ type: "none" });
    expect(() => buildDraft({ ...custom, rows: [row("1", 1), row("2", 2), row("3", 3)] }, card, today)).toThrow("add up");
    expect(() => buildDraft({ ...values, downPayment: "12000" }, card, today)).toThrow("down payment");
  });
});

describe("reminders", () => {
  const items = [1, 2].map((number) => ({
    id: `i${number}`, number, paid: 0, principalAmount: 1000, interestAmount: 0, feeAmount: 0, waivedAmount: 0,
    billingDate: new Date(2027, number, 5).getTime(), dueDate: new Date(2027, number, 25).getTime(),
  }));
  const plan = { id: "p", name: "Phone", items, summary: summarizePlan({ settledAt: null, cancelledAt: null }, items, today) };

  it("reminds three days before, on the day and the day after", () => {
    const reminders = buildReminders([plan], DEFAULT_REMINDERS, today.getTime());

    expect(reminders.slice(0, 3).map((entry) => new Date(entry.at).getDate())).toEqual([22, 25, 26]);
    expect(reminders).toHaveLength(6);
  });

  it("follows the settings and skips finished plans", () => {
    expect(buildReminders([plan], { ...DEFAULT_REMINDERS, enabled: false }, today.getTime())).toEqual([]);
    expect(buildReminders([plan], { ...DEFAULT_REMINDERS, before: false, overdue: false }, today.getTime())).toHaveLength(2);
    expect(buildReminders([{ ...plan, summary: { state: "settled" } }], DEFAULT_REMINDERS, today.getTime())).toEqual([]);
    expect(buildOverview([plan]).monthly).toBe(1000);
  });
});
