/** These errors are written for the user. Any other one gets the fallback. */
const SHOWN = ["BackupError", "ImportError", "FileTooLargeError"];

export function errorMessage(reason: unknown, fallback: string) {
  if (reason instanceof Error && SHOWN.includes(reason.name)) return reason.message;

  // The real cause shows in the Metro terminal.
  console.warn(fallback, reason);
  return fallback;
}
