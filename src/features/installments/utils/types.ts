/** A rule the schedule breaks. Its message is safe to show to the user. */
export class InstallmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InstallmentError";
  }
}

/** One part of a plan, named like its database columns. Money is centavos. */
export type ScheduleItem = {
  number: number;
  /** Milliseconds. */
  billingDate: number;
  dueDate: number | null;
  principalAmount: number;
  interestAmount: number;
  feeAmount: number;
  waivedAmount: number;
  refundedPrincipal?: number;
  refundedInterest?: number;
};

export type Interest =
  | { type: "none" }
  /** The whole interest of the plan, in centavos. */
  | { type: "fixed"; amount: number }
  /**
   * A flat add-on rate on the starting principal, in basis points (1% = 100).
   * Providers that charge on the falling balance need a custom schedule.
   */
  | { type: "rate"; basisPoints: number; basis: "monthly" | "annual" };

export type ScheduleDate = { billingDate: Date; dueDate: Date | null };
