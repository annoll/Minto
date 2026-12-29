/** These errors are written for the user. Any other one gets the fallback. */
const SHOWN = ["BackupError", "ImportError", "FileTooLargeError"];

export function errorMessage(reason: unknown, fallback: string) {
  return reason instanceof Error && SHOWN.includes(reason.name) ? reason.message : fallback;
}
