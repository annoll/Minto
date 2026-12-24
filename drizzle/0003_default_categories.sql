-- The categories every install starts with. `created_at` counts up so they can
-- be listed in this order. "Other" exists twice because a category is either
-- income or expense.
INSERT OR IGNORE INTO `categories` (`id`, `name`, `type`, `icon`, `color`, `parent_category_id`, `is_default`, `is_hidden`, `created_at`, `updated_at`)
SELECT `column1`, `column2`, `column3`, `column4`, `column5`, NULL, 1, 0,
  strftime('%s', 'now') * 1000 + `column6`, strftime('%s', 'now') * 1000 + `column6`
FROM (VALUES
  ('cat_food', 'Food', 'expense', 'fast-food', '#F97316', 1),
  ('cat_transport', 'Transport', 'expense', 'car', '#0EA5E9', 2),
  ('cat_shopping', 'Shopping', 'expense', 'cart', '#EC4899', 3),
  ('cat_bills', 'Bills', 'expense', 'flash', '#EAB308', 4),
  ('cat_health', 'Health', 'expense', 'medkit', '#EF4444', 5),
  ('cat_fun', 'Fun', 'expense', 'ticket', '#8B5CF6', 6),
  ('cat_education', 'Education', 'expense', 'book', '#6366F1', 7),
  ('cat_care', 'Care', 'expense', 'barbell', '#14B8A6', 8),
  ('cat_other_expense', 'Other', 'expense', 'grid', '#64748B', 9),
  ('cat_salary', 'Salary', 'income', 'briefcase', '#10B981', 10),
  ('cat_freelance', 'Freelance', 'income', 'laptop', '#06B6D4', 11),
  ('cat_allowance', 'Allowance', 'income', 'card', '#22C55E', 12),
  ('cat_bonus', 'Bonus', 'income', 'gift', '#F59E0B', 13),
  ('cat_commission', 'Commission', 'income', 'stats-chart', '#84CC16', 14),
  ('cat_other_income', 'Other', 'income', 'grid', '#64748B', 15)
);
