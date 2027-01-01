import { InstallmentError, type Interest, type ScheduleDate, type ScheduleItem } from "./types";

function checkCentavos(label: string, value: number, least = 0) {
  if (!Number.isSafeInteger(value) || value < least) {
    throw new InstallmentError(`Enter a valid ${label}.`);
  }
}

/** The whole plan's interest, rounded once to the nearest centavo. */
export function getTotalInterest(principal: number, months: number, interest: Interest) {
  checkCentavos("amount", principal, 1);
  checkCentavos("number of months", months, 1);

  if (interest.type === "none") return 0;
  if (interest.type === "fixed") {
    checkCentavos("interest amount", interest.amount);
    return interest.amount;
  }

  checkCentavos("interest rate", interest.basisPoints);
  const product = principal * interest.basisPoints * months;
  if (!Number.isSafeInteger(product)) throw new InstallmentError("Amount is too large.");

  return Math.round(product / (interest.basis === "monthly" ? 10_000 : 120_000));
}

/** Equal parts, with what doesn't divide added to the last one. */
export function splitEqually(total: number, parts: number) {
  checkCentavos("amount", total);
  checkCentavos("number of months", parts, 1);

  const share = Math.floor(total / parts);

  return Array.from({ length: parts }, (_, index) =>
    index === parts - 1 ? total - share * (parts - 1) : share,
  );
}

function checkDates(dates: readonly ScheduleDate[]) {
  dates.forEach(({ billingDate, dueDate }, index) => {
    const billed = billingDate.getTime();

    if (Number.isNaN(billed) || (dueDate && Number.isNaN(dueDate.getTime()))) {
      throw new InstallmentError("Choose a valid date.");
    }
    if (dueDate && dueDate.getTime() < billed) {
      throw new InstallmentError("A payment can't be due before it is billed.");
    }
    if (index > 0 && billed <= dates[index - 1].billingDate.getTime()) {
      throw new InstallmentError("Billing dates must be in order, one after another.");
    }
  });
}

type EqualInput = {
  principal: number;
  interest: Interest;
  /** One per payment left, from the date helpers. */
  dates: readonly ScheduleDate[];
  processingFee?: number;
  /** "now" leaves the fee out of the items: it is charged at once. */
  feeTiming?: "now" | "first";
  /** Above 1 when earlier payments happened before the plan was added. */
  firstNumber?: number;
};

export function buildEqualSchedule({
  principal,
  interest,
  dates,
  processingFee = 0,
  feeTiming = "first",
  firstNumber = 1,
}: EqualInput) {
  const months = dates.length;
  const totalInterest = getTotalInterest(principal, months, interest);

  checkCentavos("processing fee", processingFee);
  checkCentavos("payment number", firstNumber, 1);
  checkDates(dates);
  // Every payment has to pay something off.
  if (principal < months) {
    throw new InstallmentError("The amount is too small for that many months.");
  }

  const principals = splitEqually(principal, months);
  const interests = splitEqually(totalInterest, months);
  const items: ScheduleItem[] = dates.map(({ billingDate, dueDate }, index) => ({
    number: firstNumber + index,
    billingDate: billingDate.getTime(),
    dueDate: dueDate?.getTime() ?? null,
    principalAmount: principals[index],
    interestAmount: interests[index],
    feeAmount: index === 0 && feeTiming === "first" ? processingFee : 0,
    waivedAmount: 0,
  }));

  return { items, upfrontFee: feeTiming === "now" ? processingFee : 0 };
}

export type CustomRow = ScheduleDate & {
  principalAmount: number;
  interestAmount?: number;
  feeAmount?: number;
};

/**
 * A schedule typed in as the provider shows it. Its interest and fees are
 * taken as they are; only the principal has to add up.
 */
export function buildCustomSchedule(
  principal: number,
  rows: readonly CustomRow[],
  firstNumber = 1,
): ScheduleItem[] {
  checkCentavos("amount", principal, 1);
  checkCentavos("payment number", firstNumber, 1);
  if (rows.length === 0) throw new InstallmentError("Add at least one payment.");
  checkDates(rows);

  const items = rows.map((row, index) => {
    const { principalAmount, interestAmount = 0, feeAmount = 0 } = row;

    checkCentavos("principal", principalAmount);
    checkCentavos("interest amount", interestAmount);
    checkCentavos("fee", feeAmount);
    checkCentavos("payment", principalAmount + interestAmount + feeAmount, 1);

    return {
      number: firstNumber + index,
      billingDate: row.billingDate.getTime(),
      dueDate: row.dueDate?.getTime() ?? null,
      principalAmount,
      interestAmount,
      feeAmount,
      waivedAmount: 0,
    };
  });
  const sum = items.reduce((total, item) => total + item.principalAmount, 0);

  if (sum !== principal) {
    throw new InstallmentError("The principal of the payments must add up to the total.");
  }

  return items;
}
