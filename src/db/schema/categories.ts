import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey().notNull(),

    name: text("name").notNull(),

    type: text("type", {
      enum: ["income", "expense"],
    }).notNull(),

    icon: text("icon"),
    color: text("color"),

    parentCategoryId: text("parent_category_id").references(
      (): AnySQLiteColumn => categories.id,
    ),

    isDefault: integer("is_default", { mode: "boolean" })
      .notNull()
      .default(false),

    isHidden: integer("is_hidden", { mode: "boolean" })
      .notNull()
      .default(false),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    check(
      "categories_no_self_parent",
      sql`${table.parentCategoryId} IS NULL OR ${table.parentCategoryId} != ${table.id}`,
    ),
    index("categories_type_visibility_idx").on(
      table.type,
      table.isHidden,
    ),
    index("categories_parent_idx").on(table.parentCategoryId),
  ],
);
