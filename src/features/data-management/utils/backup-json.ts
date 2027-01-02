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
  installmentItems,
  installmentPayments,
  installmentPlans,
  refundItems,
  refunds,
  transactions,
  wallets,
} from "../../../db/schema";
import { accentNames } from "../../../theme/tokens/accents";
import type { DataSummary } from "../services/data-service";

/** Raised when the fields change, so an older app refuses a newer file. */
const FORMAT = 4;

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
  installmentPlans: (typeof installmentPlans.$inferSelect)[];
  installmentItems: (typeof installmentItems.$inferSelect)[];
  installmentPayments: (typeof installmentPayments.$inferSelect)[];
  refunds: (typeof refunds.$inferSelect)[];
  refundItems: (typeof refundItems.$inferSelect)[];
};

/**
 * The settings kept outside the database. Each one is optional, and one this app
 * can't read is skipped instead of failing the whole backup.
 */
const preferencesSchema = z.object({
  name: z.string().optional().catch(undefined),
  theme: z.enum(["light", "dark", "system"]).optional().catch(undefined),
  accent: z.enum(accentNames).optional().catch(undefined),
  outfit: z.record(z.string(), z.string()).optional().catch(undefined),
  reminders: z
    .object({ enabled: z.boolean(), before: z.boolean(), onDue: z.boolean(), overdue: z.boolean() })
    .optional()
    .catch(undefined),
});

export type BackupPreferences = z.infer<typeof preferencesSchema>;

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
  // Format 1 files have no installments.
  installmentPlans: z
    .array(
      z.object({
        id,
        walletId: id,
        name: z.string(),
        origin: z.enum(["new", "existing"]),
        purchaseTransactionId: text,
        openingAdjustmentId: text,
        upfrontFeeTransactionId: text,
        principalAmount: int,
        totalMonths: int,
        interestType: z.enum(["none", "fixed", "rate"]),
        interestValue: int,
        rateBasis: z.enum(["monthly", "annual"]).nullable(),
        processingFee: int,
        scheduleType: z.enum(["equal", "custom"]),
        billingMode: z.enum(["statement", "own_dates"]),
        settledAt: whole,
        settlementAmount: whole,
        settlementTransactionId: text,
        settlementFeeTransactionId: text,
        settlementAdjustmentId: text,
        // Added in format 3.
        cancelledAt: whole.default(null),
        downPaymentTransactionId: text.default(null),
        ...stamps,
      }),
    )
    .default([]),
  installmentItems: z
    .array(
      z.object({
        id,
        planId: id,
        number: int,
        billingDate: int,
        dueDate: whole,
        principalAmount: int,
        interestAmount: int,
        feeAmount: int,
        waivedAmount: int,
        chargeTransactionId: text,
        originalBillingDate: whole.default(null),
        originalDueDate: whole.default(null),
        // Added in format 4.
        refundedPrincipal: int.default(0),
        refundedInterest: int.default(0),
        ...stamps,
      }),
    )
    .default([]),
  installmentPayments: z
    .array(z.object({ id, itemId: id, transactionId: id, amount: int, ...stamps }))
    .default([]),
  // Files made before format 4 have no refunds.
  refunds: z
    .array(
      z.object({
        id,
        purchaseTransactionId: id,
        amount: int,
        destinationWalletId: id,
        date: int,
        note: text,
        debtTransactionId: text,
        walletTransactionId: text,
        ...stamps,
      }),
    )
    .default([]),
  refundItems: z
    .array(z.object({ id, refundId: id, itemId: id, principalAmount: int, ...stamps }))
    .default([]),
});

export function buildBackupJson(
  data: BackupData,
  now: number = Date.now(),
  preferences?: BackupPreferences,
) {
  const exportedAt = new Date(now).toISOString();

  return JSON.stringify(
    { app: "minto", format: FORMAT, exportedAt, data, preferences },
    null,
    2,
  );
}

/** What is in a backup file. Throws `BackupError` for anything else. */
export function parseBackupJson(input: string) {
  let file: unknown;

  try {
    file = JSON.parse(input.replace(/^\uFEFF/, ""));
  } catch {
    throw new BackupError(NOT_A_BACKUP);
  }

  const envelope = z
    .object({
      app: z.literal("minto"),
      format: int.positive(),
      data: z.unknown(),
      // Files made before settings were saved have none.
      preferences: preferencesSchema.optional().catch(undefined),
    })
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

  const data: BackupData = result.data;

  return { data, preferences: envelope.data.preferences ?? {} };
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
