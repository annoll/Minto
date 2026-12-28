import { and, eq } from "drizzle-orm";
import { db } from "../../../db/client";
import { budgets, categories, transactions } from "../../../db/schema";
import type { EntryType } from "../../transactions/types";

type CategoryDatabase = typeof db;

export const CATEGORY_NAME_LIMIT = 20;

/** A category rule was broken. The message can be shown to the user. */
export class CategoryRuleError extends Error {
  name = "CategoryRuleError";
}

export type CategoryInput = {
  name: string;
  icon: string;
  color: string;
};

export async function getCategory(id: string, database: CategoryDatabase = db) {
  const rows = await database.select().from(categories).where(eq(categories.id, id));

  return rows[0];
}

/** The trimmed name, once nothing else of this type that is in use has it. */
function checkName(
  name: string,
  type: EntryType,
  ownId: string,
  database: Pick<CategoryDatabase, "select">,
) {
  const trimmed = name.trim();

  if (!trimmed) throw new CategoryRuleError("Give your category a name.");
  if (trimmed.length > CATEGORY_NAME_LIMIT) {
    throw new CategoryRuleError(`Keep the name within ${CATEGORY_NAME_LIMIT} characters.`);
  }

  const taken = database
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), eq(categories.isHidden, false)))
    .all()
    .some(
      (other) => other.id !== ownId && other.name.toLowerCase() === trimmed.toLowerCase(),
    );

  if (taken) throw new CategoryRuleError("You already have a category with that name.");

  return trimmed;
}

/** The category, if it is one the user made and can change. */
function findOwn(id: string, database: Pick<CategoryDatabase, "select">) {
  const category = database.select().from(categories).where(eq(categories.id, id)).get();

  if (!category || category.isHidden) {
    throw new CategoryRuleError("This category no longer exists.");
  }
  if (category.isDefault) {
    throw new CategoryRuleError("Built-in categories can't be changed.");
  }

  return category;
}

// The callbacks are synchronous on purpose: see `transfer-service.ts`.

export async function createCategory(
  input: CategoryInput & { id: string; type: EntryType },
  database: CategoryDatabase = db,
) {
  const { id, type, icon, color } = input;

  database.transaction((tx) => {
    const name = checkName(input.name, type, id, tx);
    const now = Date.now();

    tx.insert(categories)
      .values({ id, name, type, icon, color, createdAt: now, updatedAt: now })
      .run();
  });
}

/** Changes how a category looks. Its type stays, as entries depend on it. */
export async function updateCategory(
  id: string,
  input: CategoryInput,
  database: CategoryDatabase = db,
) {
  const { icon, color } = input;

  database.transaction((tx) => {
    const name = checkName(input.name, findOwn(id, tx).type, id, tx);

    tx.update(categories)
      .set({ name, icon, color, updatedAt: Date.now() })
      .where(eq(categories.id, id))
      .run();
  });
}

/**
 * Takes a category out of use, along with its budgets. One that transactions
 * refer to is only hidden, so they keep their name and icon.
 */
export async function removeCategory(id: string, database: CategoryDatabase = db) {
  database.transaction((tx) => {
    findOwn(id, tx);
    tx.delete(budgets).where(eq(budgets.categoryId, id)).run();

    const used = tx
      .select()
      .from(transactions)
      .where(eq(transactions.categoryId, id))
      .limit(1)
      .get();

    if (used) {
      tx.update(categories)
        .set({ isHidden: true, updatedAt: Date.now() })
        .where(eq(categories.id, id))
        .run();
    } else {
      tx.delete(categories).where(eq(categories.id, id)).run();
    }
  });
}
