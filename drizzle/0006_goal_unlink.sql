-- Goals no longer link to wallets. Money that left one for a goal goes back.
UPDATE `wallets` SET `balance` = `balance` + COALESCE((SELECT SUM(CASE WHEN `type` = 'contribution' THEN `amount` ELSE -`amount` END) FROM `goal_contributions` WHERE `goal_contributions`.`wallet_id` = `wallets`.`id`), 0);--> statement-breakpoint
UPDATE `goal_contributions` SET `wallet_id` = NULL;--> statement-breakpoint
ALTER TABLE `goals` DROP COLUMN `wallet_id`;