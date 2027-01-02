import { getReminderTarget } from "../reminder-target";
import { buildReminders, DEFAULT_REMINDERS, diffReminders, LATE_DELIVERY } from "../reminders";

const at = (day: number, hour = 9) => new Date(2027, 2, day, hour).getTime();
const plan = {
  id: "p1",
  name: "Phone",
  summary: { state: "active" },
  items: [
    {
      id: "i1",
      number: 1,
      billingDate: at(5),
      dueDate: at(25),
      principalAmount: 3000,
      interestAmount: 100,
      feeAmount: 0,
      waivedAmount: 0,
      chargeTransactionId: null,
      paid: 0,
    },
  ],
};
const wantedAt = (now: number, settings = DEFAULT_REMINDERS, plans = [plan]) =>
  buildReminders(plans, settings, now - LATE_DELIVERY);
const onPhone = (reminders: ReturnType<typeof buildReminders>) =>
  reminders.map((r) => ({
    identifier: r.id,
    content: { title: r.title, body: r.body, data: { planId: r.planId, at: r.at } },
  }));

describe("diffReminders", () => {
  it("schedules once, then leaves unchanged reminders alone", () => {
    const wanted = wantedAt(at(1));

    expect(diffReminders([], wanted, at(1)).schedule).toHaveLength(3);
    expect(diffReminders(onPhone(wanted), wanted, at(1))).toEqual({ cancel: [], schedule: [] });
  });

  it("replaces one whose amount changed and cancels what is no longer wanted", () => {
    const phone = onPhone(wantedAt(at(1)));
    const paidSome = [{ ...plan, items: [{ ...plan.items[0], paid: 100 }] }];

    expect(diffReminders(phone, wantedAt(at(1), DEFAULT_REMINDERS, paidSome), at(1)).schedule).toHaveLength(3);
    for (const off of [
      wantedAt(at(1), { ...DEFAULT_REMINDERS, enabled: false }),
      wantedAt(at(1), DEFAULT_REMINDERS, [{ ...plan, summary: { state: "settled" } }]),
    ]) {
      expect(diffReminders(phone, off, at(1))).toEqual({ cancel: phone.map((p) => p.identifier), schedule: [] });
    }
  });

  it("does not cancel or repeat a reminder that is only just late", () => {
    const phone = onPhone(wantedAt(at(1)));
    const now = at(22) + 60_000;
    const result = diffReminders(phone, wantedAt(now), now);

    expect(result).toEqual({ cancel: [], schedule: [] });
  });

  it("schedules reminders saved without a plan id again, and ignores other apps' ids", () => {
    const wanted = wantedAt(at(1));
    const old = [
      ...onPhone(wanted).map((p) => ({ ...p, content: { ...p.content, data: null } })),
      { identifier: "other", content: {} },
    ];
    const result = diffReminders(old, wanted, at(1));

    expect(result.schedule).toHaveLength(3);
    expect(result.cancel).toEqual([]);
  });
});

describe("getReminderTarget", () => {
  const exists = (id: string) => id === "p1";

  it("leads to the plan, or to the list when it is gone", () => {
    expect(getReminderTarget("installment:i1:due", { planId: "p1" }, exists)).toEqual({ planId: "p1", missing: false });
    expect(getReminderTarget("installment:i1:due", { planId: "gone" }, exists)).toEqual({ planId: null, missing: true });
    expect(getReminderTarget("installment:i1:due", {}, exists)).toEqual({ planId: null, missing: false });
    expect(getReminderTarget("installment:i1:due", { planId: "p1" }, () => { throw new Error(); })).toEqual({ planId: null, missing: true });
    expect(getReminderTarget("other", { planId: "p1" }, exists)).toBeNull();
  });
});
