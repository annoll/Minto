import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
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

/** Every subcategory of one type, hidden ones included, oldest first. */
export async function listSubcategories(
  type: EntryType,
  database: CategoryDatabase = db,
) {
  return database
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), isNotNull(categories.parentCategoryId)))
    .orderBy(asc(categories.createdAt), asc(categories.id));
}

/**
 * The trimmed name, once no other category in use beside it has it: the others
 * of its type, or for a subcategory, those of its parent.
 */
function checkName(
  name: string,
  { type, parentId }: { type: EntryType; parentId: string | null },
  ownId: string,
  database: Pick<CategoryDatabase, "select">,
) {
  const trimmed = name.trim();

  if (!trimmed) throw new CategoryRuleError("Give it a name.");
  if (trimmed.length > CATEGORY_NAME_LIMIT) {
    throw new CategoryRuleError(`Keep the name within ${CATEGORY_NAME_LIMIT} characters.`);
  }

  const taken = database
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.type, type),
        eq(categories.isHidden, false),
        parentId
          ? eq(categories.parentCategoryId, parentId)
          : isNull(categories.parentCategoryId),
      ),
    )
    .all()
    .some(
      (other) => other.id !== ownId && other.name.toLowerCase() === trimmed.toLowerCase(),
    );

  if (taken) throw new CategoryRuleError("That name is already used here.");

  return trimmed;
}

function find(id: string, database: Pick<CategoryDatabase, "select">) {
  return database.select().from(categories).where(eq(categories.id, id)).get();
}

/** The category, if it is one the user made and can change. */
function findOwn(id: string, database: Pick<CategoryDatabase, "select">) {
  const category = find(id, database);

  if (!category || category.isHidden || category.parentCategoryId) {
    throw new CategoryRuleError("This category no longer exists.");
  }
  if (category.isDefault) {
    throw new CategoryRuleError("Built-in categories can't be changed.");
  }

  return category;
}

function findSubcategory(id: string, database: Pick<CategoryDatabase, "select">) {
  const subcategory = find(id, database);

  if (!subcategory?.parentCategoryId) {
    throw new CategoryRuleError("This subcategory no longer exists.");
  }

  return { ...subcategory, parentId: subcategory.parentCategoryId };
}

// The callbacks are synchronous on purpose: see `transfer-service.ts`.

export async function createCategory(
  input: CategoryInput & { id: string; type: EntryType },
  database: CategoryDatabase = db,
) {
  const { id, type, icon, color } = input;

  database.transaction((tx) => {
    const name = checkName(input.name, { type, parentId: null }, id, tx);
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
    const { type } = findOwn(id, tx);
    const name = checkName(input.name, { type, parentId: null }, id, tx);

    tx.update(categories)
      .set({ name, icon, color, updatedAt: Date.now() })
      .where(eq(categories.id, id))
      .run();
  });
}

/** Adds a subcategory. It has no icon or color: the parent's are shown. */
export async function createSubcategory(
  { id, parentId, name }: { id: string; parentId: string; name: string },
  database: CategoryDatabase = db,
) {
  database.transaction((tx) => {
    const parent = find(parentId, tx);

    if (!parent || parent.isHidden || parent.parentCategoryId) {
      throw new CategoryRuleError("This category no longer exists.");
    }

    const { type } = parent;
    const now = Date.now();

    tx.insert(categories)
      .values({
        id,
        name: checkName(name, { type, parentId }, id, tx),
        type,
        parentCategoryId: parentId,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  });
}

export async function renameSubcategory(
  id: string,
  name: string,
  database: CategoryDatabase = db,
) {
  database.transaction((tx) => {
    const subcategory = findSubcategory(id, tx);

    tx.update(categories)
      .set({ name: checkName(name, subcategory, id, tx), updatedAt: Date.now() })
      .where(eq(categories.id, id))
      .run();
  });
}

/** A hidden subcategory can't be picked, but its transactions keep it. */
export async function setSubcategoryHidden(
  id: string,
  isHidden: boolean,
  database: CategoryDatabase = db,
) {
  database.transaction((tx) => {
    const subcategory = findSubcategory(id, tx);

    // Its name may have been given to another one since.
    if (!isHidden) checkName(subcategory.name, subcategory, id, tx);

    tx.update(categories)
      .set({ isHidden, updatedAt: Date.now() })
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
      tx.delete(categories).where(eq(categories.parentCategoryId, id)).run();
      tx.delete(categories).where(eq(categories.id, id)).run();
    }
  });
}
