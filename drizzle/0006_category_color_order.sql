-- Corrected colors for Bills to Education. The others stay as they were.
UPDATE `categories` SET `color` = CASE `id`
  WHEN 'cat_bills' THEN '#EAB308'
  WHEN 'cat_health' THEN '#EF4444'
  WHEN 'cat_fun' THEN '#8B5CF6'
  ELSE '#6366F1'
END
WHERE `id` IN ('cat_bills', 'cat_health', 'cat_fun', 'cat_education');
