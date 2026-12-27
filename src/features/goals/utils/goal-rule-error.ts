/** A goal rule was broken. The message can be shown to the user. */
export class GoalRuleError extends Error {
  name = "GoalRuleError";
}

/** What to show when saving a goal didn't work. */
export function goalErrorMessage(reason: unknown) {
  return reason instanceof GoalRuleError ? reason.message : "Couldn't save. Please try again.";
}
