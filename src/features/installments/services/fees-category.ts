import { and, eq, isNull, sql } from "drizzle-orm";
import type { db } from "../../../db/client";
import { categories } from "../../../db/schema";

export const FEES_CATEGORY_ID = "cat_fees_interest";
const NAME = "Fees & Interest";

/**
 * The expense category for installment interest and fees: the built-in one, the
 * user's own of the same name, or a new built-in one. Made when first needed,
 * as restoring an older backup can remove it.
 */
export function ensureFeesCategory(tx: Pick<typeof db, "select" | "insert">) {
  const found =
    tx.select().from(categories).where(eq(categories.id, FEES_CATEGORY_ID)).get() ??
    tx
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.type, "expense"),
          eq(categories.isHidden, false),
          isNull(categories.parentCategoryId),
          eq(sql`lower(${categories.name})`, NAME.toLowerCase()),
        ),
      )
      .get();

  if (found) return found.id;

  const now = Date.now();
  tx.insert(categories)
    .values({
      id: FEES_CATEGORY_ID,
      name: NAME,
      type: "expense",
      icon: "receipt",
      color: "#64748B",
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return FEES_CATEGORY_ID;
}
