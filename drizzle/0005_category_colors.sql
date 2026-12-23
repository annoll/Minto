-- Colors for the default categories. Both "Other" categories share one.
UPDATE `categories` SET `color` = CASE `id`
  WHEN 'cat_food' THEN '#F97316'
  WHEN 'cat_transport' THEN '#0EA5E9'
  WHEN 'cat_shopping' THEN '#EC4899'
  WHEN 'cat_bills' THEN '#EC4899'
  WHEN 'cat_health' THEN '#EAB308'
  WHEN 'cat_fun' THEN '#EF4444'
  WHEN 'cat_education' THEN '#8B5CF6'
  WHEN 'cat_care' THEN '#14B8A6'
  WHEN 'cat_salary' THEN '#10B981'
  WHEN 'cat_freelance' THEN '#06B6D4'
  WHEN 'cat_allowance' THEN '#22C55E'
  WHEN 'cat_bonus' THEN '#F59E0B'
  WHEN 'cat_commission' THEN '#84CC16'
  ELSE '#64748B'
END
WHERE `id` IN (
  'cat_food', 'cat_transport', 'cat_shopping', 'cat_bills', 'cat_health',
  'cat_fun', 'cat_education', 'cat_care', 'cat_other_expense', 'cat_salary',
  'cat_freelance', 'cat_allowance', 'cat_bonus', 'cat_commission', 'cat_other_income'
);
