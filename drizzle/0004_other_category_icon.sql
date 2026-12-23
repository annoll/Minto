-- Both "Other" categories use the grid icon. A separate migration, because
-- `default_categories` may already have run.
UPDATE `categories` SET `icon` = 'grid' WHERE `id` = 'cat_other_income';
