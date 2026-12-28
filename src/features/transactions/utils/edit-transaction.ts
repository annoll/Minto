import type { Wallet } from "../../wallets/types";
import { parseMoneyToCentavos } from "../../wallets/utils/parse-money";
import { formatCurrency } from "../../../lib/utils/format-currency";
import type { TransactionChanges } from "../services/transaction-service";
import type { TransactionDetails } from "../types";
import { balanceEffects } from "./balance-effects";
import { checkAmount } from "./check-amount";

export type EditValues = {
  /** The typed amount. For an adjustment, the correct balance. */
  amount: string;
  walletId: string;
  destinationWalletId: string | null;
  categoryId: string | null;
  subcategoryId?: string | null;
  note: string;
  /** Milliseconds. */
  date: number;
};

type EditWallet = Pick<Wallet, "id" | "name" | "type" | "balance" | "creditLimit">;

export type EditCheck = {
  /** What to save. Null while something is missing or wrong. */
  changes: TransactionChanges | null;
  error?: string;
  warning?: string;
};

/** What a wallet would hold if this transaction had never happened. */
export function balanceWithout(entry: TransactionDetails, wallet: EditWallet) {
  return balanceEffects(entry).reduce(
    (balance, effect) =>
      effect.walletId === wallet.id ? balance - effect.amount : balance,
    wallet.balance,
  );
}

/**
 * Checks the edit form against the wallets, so a problem shows while typing.
 * `updateTransaction` checks the same rules again when saving.
 */
export function checkEdit(
  entry: TransactionDetails,
  values: EditValues,
  wallets: readonly EditWallet[],
): EditCheck {
  const { id, type } = entry;
  const { note, date, walletId, destinationWalletId, categoryId } = values;
  const find = (wanted: string | null) => wallets.find((item) => item.id === wanted);
  const wallet = find(walletId);
  const amount = parseMoneyToCentavos(values.amount);
  let changes: TransactionChanges;
  let warning: string | undefined;

  if (amount === null) return { changes: null, error: "Enter a valid amount." };
  if (!wallet) return { changes: null };

  if (type === "adjustment") {
    // An empty field isn't the same as zero.
    if (values.amount.replace(".", "") === "" || entry.balanceAfter === null) {
      return { changes: null };
    }
    if (amount === entry.balanceAfter - entry.amount) {
      return {
        changes: null,
        error: "That's the previous balance. Delete the adjustment instead.",
      };
    }

    changes = { id, type, note, balance: amount };
  } else if (amount === 0) {
    return { changes: null };
  } else if (type === "transfer") {
    const destination = find(destinationWalletId);
    if (!destination) return { changes: null };

    const available = balanceWithout(entry, wallet);
    if (amount > available) {
      return {
        changes: null,
        error: `${wallet.name} only has ${formatCurrency(Math.max(available, 0))} for this.`,
      };
    }

    // A card's balance is negative while money is owed.
    const owed = -balanceWithout(entry, destination);
    if (destination.type === "credit" && amount > owed) {
      return {
        changes: null,
        error: `Only ${formatCurrency(Math.max(owed, 0))} is owed on ${destination.name}.`,
      };
    }

    changes = {
      id,
      type,
      note,
      date,
      amount,
      walletId,
      destinationWalletId: destination.id,
    };
  } else {
    const check = checkAmount(
      type,
      { ...wallet, balance: balanceWithout(entry, wallet) },
      amount,
    );
    if (check.error) return { changes: null, error: check.error };
    if (!categoryId) return { changes: null };

    warning = check.warning;
    const { subcategoryId } = values;
    changes = { id, type, note, date, amount, walletId, categoryId, subcategoryId };
  }

  // Lowering or moving a transaction can leave its old wallet short.
  const after = balanceEffects(
    changes.type === "adjustment"
      ? {
          type,
          walletId,
          destinationWalletId: null,
          amount: changes.balance - (entry.balanceAfter! - entry.amount),
        }
      : {
          type,
          walletId,
          destinationWalletId: changes.type === "transfer" ? destinationWalletId : null,
          amount,
        },
  );

  for (const item of wallets) {
    const next = after.reduce(
      (balance, effect) =>
        effect.walletId === item.id ? balance + effect.amount : balance,
      balanceWithout(entry, item),
    );

    if (item.type !== "credit" && next < 0 && next < item.balance) {
      return { changes: null, error: `${item.name} doesn't have enough balance for this change.` };
    }
    if (item.type === "credit" && next > 0 && next > item.balance) {
      return { changes: null, error: `${item.name} would be overpaid.` };
    }
  }

  return { changes, warning };
}
