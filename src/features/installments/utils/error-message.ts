/** Rule errors carry a message the user can read; anything else gets a plain one. */
const READABLE = [
  "InstallmentError",
  "TransactionRuleError",
  "InsufficientBalanceError",
  "OverpaymentError",
  "EarlyInstallmentError",
];

export function installmentErrorMessage(reason: unknown) {
  return reason instanceof Error && READABLE.includes(reason.name)
    ? reason.message
    : "Couldn't save. Please try again.";
}
