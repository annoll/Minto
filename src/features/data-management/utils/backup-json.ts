/**
 * The full backup as JSON: how it is written, and what is accepted back. Money
 * stays in integer centavos and dates in milliseconds, as they are stored.
 */
import { z } from "zod";
import type {
  budgets,
  categories,
  goalContributions,
  goals,
  transactions,
  wallets,
} from "../../../db/schema";
import type { DataSummary } from "../services/data-service";

/** Raised when the fields change, so an older app refuses a newer file. */
const FORMAT = 1;

/** Why a file can't be restored. The message can be shown to the user. */
export class BackupError extends Error {
  name = "BackupError";
}

export const NOT_A_BACKUP = "This file isn't a Minto JSON backup.";
export const DAMAGED = "This backup is damaged and can't be restored.";

/** Everything the database holds. Adding a column makes this file fail to type check. */
export type BackupData = {
  wallets: (typeof wallets.$inferSelect)[];
  categories: (typeof categories.$inferSelect)[];
  transactions: (typeof transactions.$inferSelect)[];
  budgets: (typeof budgets.$inferSelect)[];
  goals: (typeof goals.$inferSelect)[];
  goalContributions: (typeof goalContributions.$inferSelect)[];
};

const id = z.string().min(1);
const int = z.int();
const flag = z.boolean();
const text = z.string().nullable();
const whole = int.nullable();
const stamps = { createdAt: int, updatedAt: int };

const dataSchema = z.object({
  wallets: z.array(
    z.object({
      id,
      name: z.string(),
      type: z.enum(["cash", "debit", "credit", "ewallet", "savings"]),
      startingBalance: int,
      balance: int,
      isArchived: flag,
      styleColor: text,
      styleIcon: text,
      styleBrand: text,
      creditSubtype: z.enum(["credit_card", "bnpl"]).nullable(),
      creditLimit: whole,
      billingDay: whole,
      dueDay: whole,
      currency: z.string(),
      ...stamps,
    }),
  ),
  categories: z.array(
    z.object({
      id,
      name: z.string(),
      type: z.enum(["income", "expense"]),
      icon: text,
      color: text,
      parentCategoryId: text,
      isDefault: flag,
      isHidden: flag,
      ...stamps,
    }),
  ),
  transactions: z.array(
    z.object({
      id,
      type: z.enum(["income", "expense", "transfer", "adjustment"]),
      amount: int,
      walletId: id,
      destinationWalletId: text,
      categoryId: text,
      subcategoryId: text,
      note: text,
      date: int,
      balanceAfter: whole,
      ...stamps,
    }),
  ),
  budgets: z.array(
    z.object({
      id,
      categoryId: text,
      subcategoryId: text,
      amount: int,
      period: z.enum(["weekly", "monthly", "yearly"]),
      startDate: int,
      endDate: int,
      ...stamps,
    }),
  ),
  goals: z.array(
    z.object({
      id,
      name: z.string(),
      targetAmount: int,
      targetDate: whole,
      icon: z.string(),
      color: z.string(),
      status: z.enum(["active", "completed", "archived"]),
      ...stamps,
    }),
  ),
  goalContributions: z.array(
    z.object({
      id,
      goalId: id,
      walletId: text,
      type: z.enum(["contribution", "withdrawal"]),
      amount: int,
      date: int,
      note: text,
      ...stamps,
    }),
  ),
});

export function buildBackupJson(data: BackupData, now: number = Date.now()) {
  return JSON.stringify(
    { app: "minto", format: FORMAT, exportedAt: new Date(now).toISOString(), data },
    null,
    2,
  );
}

/** The data in a backup file. Throws `BackupError` for anything else. */
export function parseBackupJson(input: string): BackupData {
  let file: unknown;

  try {
    file = JSON.parse(input.replace(/^\uFEFF/, ""));
  } catch {
    throw new BackupError(NOT_A_BACKUP);
  }

  const envelope = z
    .object({ app: z.literal("minto"), format: int.positive(), data: z.unknown() })
    .safeParse(file);

  if (!envelope.success) throw new BackupError(NOT_A_BACKUP);
  if (envelope.data.format > FORMAT) {
    throw new BackupError("This backup is from a newer Minto. Update the app first.");
  }

  const result = dataSchema.safeParse(envelope.data.data);

  if (!result.success) {
    const [list, index] = result.error.issues[0].path;
    const where =
      typeof index === "number" ? ` Check ${String(list)}, entry ${index + 1}.` : "";

    throw new BackupError(`${DAMAGED}${where}`);
  }

  return result.data;
}

export function summarizeBackup(data: BackupData): DataSummary {
  return {
    wallets: data.wallets.length,
    transactions: data.transactions.length,
    budgets: data.budgets.length,
    goals: data.goals.length,
    categories: data.categories.filter((category) => !category.isDefault).length,
    latest: data.transactions.reduce<number | null>(
      (latest, { date }) => (latest === null || date > latest ? date : latest),
      null,
    ),
  };
}
