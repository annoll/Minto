const READABLE = ["RefundError", "TransactionRuleError", "InstallmentError"];

/** What to tell the user. Anything unexpected stays out of the screen. */
export function refundErrorMessage(reason: unknown) {
  return reason instanceof Error && READABLE.includes(reason.name)
    ? reason.message
    : "Couldn't save. Please try again.";
}
