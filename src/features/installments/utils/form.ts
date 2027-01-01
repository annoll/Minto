/** Turns what was typed on the add screen into a schedule and its amounts. */
import { parseMoneyToCentavos } from "../../wallets/utils/parse-money";
import { buildCustomSchedule, buildEqualSchedule } from "./schedule";
import { getMonthlySchedule, getStatementSchedule } from "./schedule-dates";
import { InstallmentError, type Interest, type ScheduleItem } from "./types";

export type InterestKind = "none" | "fixed" | "monthly" | "annual";

/** One custom payment as typed. */
export type FormRow = {
  billingDate: number;
  dueDate: number | null;
  principal: string;
  interest: string;
  fee: string;
};

export type FormValues = {
  kind: "new" | "existing";
  /** "linked" uses an expense already recorded on the card. */
  source: "record" | "linked";
  linkedAmount: number;
  price: string;
  downPayment: string;
  purchaseDate: number;
  /** All the payments of a new plan, or the ones left of an existing one. */
  months: string;
  paidMonths: string;
  remaining: string;
  billing: "statement" | "own";
  /** The first statement, or the first due date. Null takes the usual one. */
  firstDate: number | null;
  interest: InterestKind;
  interestValue: string;
  fee: string;
  feeTiming: "now" | "first";
  schedule: "equal" | "custom";
  /** Custom payments the user changed. Null follows the equal split. */
  rows: FormRow[] | null;
};

type Card = { billingDay: number | null; dueDay: number | null };

export function readMoney(input: string, label: string) {
  const value = parseMoneyToCentavos(input);
  if (value === null) throw new InstallmentError(`Enter a valid ${label}.`);

  return value;
}

export const moneyText = (centavos: number) => (centavos === 0 ? "" : (centavos / 100).toFixed(2));

function readCount(input: string, label: string, least: number) {
  const value = Number(input.trim() || (least === 0 ? "0" : ""));

  if (!Number.isInteger(value) || value < least || value > 600) {
    throw new InstallmentError(`Enter ${label}.`);
  }

  return value;
}

/** A month after `time`, on the same day or the month's last one. */
export function addMonth(time: number) {
  const date = new Date(time);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = Math.min(date.getDate(), new Date(year, month + 1, 0).getDate());

  return new Date(year, month, day).getTime();
}

export const toRows = (items: readonly ScheduleItem[]): FormRow[] =>
  items.map((item) => ({
    billingDate: item.billingDate,
    dueDate: item.dueDate,
    principal: moneyText(item.principalAmount),
    interest: moneyText(item.interestAmount),
    fee: moneyText(item.feeAmount),
  }));

export function buildDraft(values: FormValues, card: Card, today: Date) {
  const existing = values.kind === "existing";
  const linked = !existing && values.source === "linked";
  const price = existing
    ? readMoney(values.remaining, "remaining amount")
    : linked
      ? values.linkedAmount
      : readMoney(values.price, "price");
  const down = !existing && !linked ? readMoney(values.downPayment, "down payment") : 0;

  if (price <= 0) {
    throw new InstallmentError(
      existing ? "Enter what is left to pay." : linked ? "Choose a purchase." : "Enter the price.",
    );
  }
  if (down >= price) throw new InstallmentError("The down payment must be less than the price.");

  const principal = price - down;
  const months = readCount(values.months, "the number of payments", 1);
  const paidMonths = existing ? readCount(values.paidMonths, "how many are paid", 0) : 0;
  const fee = existing ? 0 : readMoney(values.fee, "processing fee");
  const billingMode = values.billing === "statement" && card.billingDay ? "statement" : "own_dates";
  const start = existing ? today.getTime() : values.purchaseDate;
  const dates =
    billingMode === "statement"
      ? getStatementSchedule({
          billingDay: card.billingDay!,
          dueDay: card.dueDay,
          from: new Date(values.firstDate ?? start),
          count: months,
        })
      : getMonthlySchedule(new Date(values.firstDate ?? addMonth(start)), months);

  const interestAmount = values.interest === "none" ? 0 : readMoney(values.interestValue, "interest");
  let interest: Interest =
    values.interest === "none"
      ? { type: "none" }
      : values.interest === "fixed"
        ? { type: "fixed", amount: interestAmount }
        : // "1.5" percent reads as 150 hundredths: basis points.
          { type: "rate", basisPoints: interestAmount, basis: values.interest };

  const equal = buildEqualSchedule({
    principal,
    interest,
    dates,
    processingFee: fee,
    feeTiming: values.feeTiming,
    firstNumber: paidMonths + 1,
  });
  let items = equal.items;

  if (values.schedule === "custom" && values.rows?.length === months) {
    items = buildCustomSchedule(
      principal,
      values.rows.map((row) => ({
        billingDate: new Date(row.billingDate),
        dueDate: row.dueDate === null ? null : new Date(row.dueDate),
        principalAmount: readMoney(row.principal, "principal"),
        interestAmount: readMoney(row.interest, "interest"),
        feeAmount: readMoney(row.fee, "fee"),
      })),
      paidMonths + 1,
    );
    const total = items.reduce((sum, item) => sum + item.interestAmount, 0);
    if (total === 0) interest = { type: "none" };
    else if (interest.type !== "rate") interest = { type: "fixed", amount: total };
  }

  return {
    price,
    downPayment: down,
    principal,
    items,
    upfrontFee: equal.upfrontFee,
    interest,
    billingMode: billingMode as "statement" | "own_dates",
    totalMonths: paidMonths + months,
  };
}
