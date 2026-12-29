import { eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { categories, transactions, wallets } from "../../../db/schema";
import { getWalletChanges, type ImportEntry } from "../utils/import-plan";

type ImportDatabase = typeof db;

/** Why the import was refused. The message can be shown to the user. */
export class ImportError extends Error {
  name = "ImportError";
}

type ImportOptions = {
  /**
   * Leaves every wallet at its balance, by recording one adjustment that
   * cancels out what the imported entries did to it. Off moves the balances.
   */
  keepBalances: boolean;
  createId: () => string;
  now?: number;
  /** The note on the balancing adjustments. */
  adjustmentNote?: string;
};

/** Saves all the entries, or none of them. */
export async function saveImport(
  entries: readonly ImportEntry[],
  { keepBalances, createId, now = Date.now(), adjustmentNote = "CSV import" }: ImportOptions,
  database: ImportDatabase = db,
) {
  // Synchronous on purpose: the Expo SQLite driver commits as soon as the
  // callback returns.
  database.transaction((tx) => {
    const byId = new Map(
      tx.select().from(categories).all().map((category) => [category.id, category]),
    );

    for (const [walletId, change] of getWalletChanges(entries)) {
      const wallet = tx.select().from(wallets).where(eq(wallets.id, walletId)).get();

      if (!wallet || wallet.isArchived) {
        throw new ImportError("A wallet in this import is no longer available.");
      }
      if (change === 0) continue;

      if (keepBalances) {
        tx.insert(transactions)
          .values({
            id: createId(),
            type: "adjustment",
            amount: -change,
            walletId,
            balanceAfter: wallet.balance,
            note: adjustmentNote,
            date: now,
            createdAt: now,
            updatedAt: now,
          })
          .run();
        continue;
      }

      const balance = wallet.balance + change;

      if (!Number.isSafeInteger(balance)) throw new ImportError("Amounts are too large.");
      if (wallet.type !== "credit" && balance < 0 && change < 0) {
        throw new ImportError(
          `${wallet.name} doesn't have enough balance. Choose "Keep as is" instead.`,
        );
      }
      if (wallet.type === "credit" && balance > 0 && change > 0) {
        throw new ImportError(
          `${wallet.name} would be overpaid. Choose "Keep as is" instead.`,
        );
      }

      tx.update(wallets)
        .set({ balance, updatedAt: now })
        .where(eq(wallets.id, walletId))
        .run();
    }

    for (const entry of entries) {
      const { type, amount, categoryId } = entry;

      if (
        !Number.isSafeInteger(amount) ||
        (type === "adjustment" ? amount === 0 : amount <= 0)
      ) {
        throw new ImportError("An amount isn't valid.");
      }
      if (
        (type === "expense" || type === "income") &&
        byId.get(categoryId ?? "")?.type !== type
      ) {
        throw new ImportError("A category in this import is no longer available.");
      }

      tx.insert(transactions)
        .values({ ...entry, id: createId(), createdAt: now, updatedAt: now })
        .run();
    }
  });
}
