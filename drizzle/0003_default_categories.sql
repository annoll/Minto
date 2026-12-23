-- The categories every install starts with. `created_at` counts up so they can
-- be listed in this order. "Other" exists twice because a category is either
-- income or expense.
INSERT OR IGNORE INTO `categories` (`id`, `name`, `type`, `icon`, `color`, `parent_category_id`, `is_default`, `is_hidden`, `created_at`, `updated_at`)
SELECT `column1`, `column2`, `column3`, `column4`, NULL, NULL, 1, 0,
  strftime('%s', 'now') * 1000 + `column5`, strftime('%s', 'now') * 1000 + `column5`
FROM (VALUES
  ('cat_food', 'Food', 'expense', 'fast-food', 1),
  ('cat_transport', 'Transport', 'expense', 'car', 2),
  ('cat_shopping', 'Shopping', 'expense', 'cart', 3),
  ('cat_bills', 'Bills', 'expense', 'flash', 4),
  ('cat_health', 'Health', 'expense', 'medkit', 5),
  ('cat_fun', 'Fun', 'expense', 'ticket', 6),
  ('cat_education', 'Education', 'expense', 'book', 7),
  ('cat_care', 'Care', 'expense', 'barbell', 8),
  ('cat_other_expense', 'Other', 'expense', 'grid', 9),
  ('cat_salary', 'Salary', 'income', 'briefcase', 10),
  ('cat_freelance', 'Freelance', 'income', 'laptop', 11),
  ('cat_allowance', 'Allowance', 'income', 'card', 12),
  ('cat_bonus', 'Bonus', 'income', 'gift', 13),
  ('cat_commission', 'Commission', 'income', 'stats-chart', 14),
  ('cat_other_income', 'Other', 'income', 'ribbon', 15)
);
