/** How Minto feels about what was just done. */
import type { MascotMood } from "../../../components/ui/mascot";

/** One expense above this, in centavos, makes Minto sad, as going over budget does. */
export const BIG_EXPENSE = 200_000;

/** How long a passing mood is shown on Home. Idle and sad don't pass. */
export const MOOD_DURATION: Partial<Record<MascotMood, number>> = {
  excited: 3600,
  celebrate: 5000,
};

export type Reaction = {
  mood: Exclude<MascotMood, "idle">;
  /** Good enough news to lift Minto out of being sad. */
  cheers: boolean;
};

/** For a new expense or income. `amount` is in centavos. */
export function reactionToEntry(entry: {
  type: "expense" | "income";
  amount: number;
  categoryId: string;
  /** The expense left its category past a budget. */
  overBudget?: boolean;
}): Reaction {
  if (entry.type === "income") {
    const mood = entry.categoryId === "cat_salary" ? "celebrate" : "excited";

    return { mood, cheers: true };
  }

  const isSad = entry.overBudget || entry.amount > BIG_EXPENSE;

  return { mood: isSad ? "sad" : "excited", cheers: false };
}

/**
 * For money moved between wallets: paying a card off, or putting money into
 * savings. `destination.balance` is from before the move.
 */
export function reactionToTransfer(
  amount: number,
  destination: { type: string; balance: number },
): Reaction | null {
  if (destination.type === "credit") {
    // A card's balance is negative while money is owed.
    return amount >= -destination.balance ? { mood: "celebrate", cheers: true } : null;
  }

  return destination.type === "savings" ? { mood: "excited", cheers: false } : null;
}

/** The mood after a reaction. A sad Minto only changes for good news. */
export function nextMood(current: MascotMood, reaction: Reaction): MascotMood {
  if (current === "sad" && !reaction.cheers) return "sad";

  return reaction.mood;
}
