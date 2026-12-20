CREATE TABLE `goal_contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`goal_id` text NOT NULL,
	`wallet_id` text,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`date` integer NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "goal_contributions_amount_positive" CHECK("goal_contributions"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `goal_contributions_goal_date_idx` ON `goal_contributions` (`goal_id`,`date`);--> statement-breakpoint
CREATE INDEX `goal_contributions_wallet_idx` ON `goal_contributions` (`wallet_id`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`target_amount` integer NOT NULL,
	`target_date` integer,
	`icon` text NOT NULL,
	`color` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "goals_target_positive" CHECK("goals"."target_amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `goals_status_idx` ON `goals` (`status`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`icon` text,
	`color` text,
	`parent_category_id` text,
	`is_default` integer DEFAULT false NOT NULL,
	`is_hidden` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`parent_category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "categories_no_self_parent" CHECK("__new_categories"."parent_category_id" IS NULL OR "__new_categories"."parent_category_id" != "__new_categories"."id")
);
--> statement-breakpoint
INSERT INTO `__new_categories`("id", "name", "type", "icon", "color", "parent_category_id", "is_default", "is_hidden", "created_at", "updated_at") SELECT "id", "name", "type", "icon", "color", "parent_category_id", "is_default", "is_hidden", "created_at", "updated_at" FROM `categories`;--> statement-breakpoint
DROP TABLE `categories`;--> statement-breakpoint
ALTER TABLE `__new_categories` RENAME TO `categories`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `categories_type_visibility_idx` ON `categories` (`type`,`is_hidden`);--> statement-breakpoint
CREATE INDEX `categories_parent_idx` ON `categories` (`parent_category_id`);--> statement-breakpoint
CREATE TABLE `__new_budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text,
	`subcategory_id` text,
	`amount` integer NOT NULL,
	`period` text NOT NULL,
	`start_date` integer NOT NULL,
	`end_date` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`subcategory_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "budgets_amount_positive" CHECK("__new_budgets"."amount" > 0),
	CONSTRAINT "budgets_valid_date_range" CHECK("__new_budgets"."end_date" >= "__new_budgets"."start_date"),
	CONSTRAINT "budgets_valid_subcategory" CHECK("__new_budgets"."subcategory_id" IS NULL OR "__new_budgets"."category_id" IS NOT NULL)
);
--> statement-breakpoint
INSERT INTO `__new_budgets`("id", "category_id", "subcategory_id", "amount", "period", "start_date", "end_date", "created_at", "updated_at") SELECT "id", "category_id", "subcategory_id", "amount", "period", "start_date", "end_date", "created_at", "updated_at" FROM `budgets`;--> statement-breakpoint
DROP TABLE `budgets`;--> statement-breakpoint
ALTER TABLE `__new_budgets` RENAME TO `budgets`;--> statement-breakpoint
CREATE INDEX `budgets_period_dates_idx` ON `budgets` (`period`,`start_date`,`end_date`);--> statement-breakpoint
CREATE INDEX `budgets_category_period_idx` ON `budgets` (`category_id`,`period`);--> statement-breakpoint
CREATE INDEX `budgets_subcategory_period_idx` ON `budgets` (`subcategory_id`,`period`);--> statement-breakpoint
CREATE TABLE `__new_wallets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`starting_balance` integer DEFAULT 0 NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`style_color` text,
	`style_icon` text,
	`style_brand` text,
	`credit_subtype` text,
	`credit_limit` integer,
	`billing_day` integer,
	`due_day` integer,
	`currency` text DEFAULT 'PHP' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "wallets_credit_fields_valid" CHECK((
        ("__new_wallets"."type" = 'credit'
          AND "__new_wallets"."credit_subtype" IS NOT NULL)
        OR
        ("__new_wallets"."type" != 'credit'
          AND "__new_wallets"."credit_subtype" IS NULL
          AND "__new_wallets"."credit_limit" IS NULL
          AND "__new_wallets"."billing_day" IS NULL
          AND "__new_wallets"."due_day" IS NULL)
      )),
	CONSTRAINT "wallets_credit_limit_positive" CHECK("__new_wallets"."credit_limit" IS NULL OR "__new_wallets"."credit_limit" > 0),
	CONSTRAINT "wallets_billing_day_valid" CHECK("__new_wallets"."billing_day" IS NULL OR "__new_wallets"."billing_day" BETWEEN 1 AND 31),
	CONSTRAINT "wallets_due_day_valid" CHECK("__new_wallets"."due_day" IS NULL OR "__new_wallets"."due_day" BETWEEN 1 AND 31)
);
--> statement-breakpoint
INSERT INTO `__new_wallets`("id", "name", "type", "starting_balance", "balance", "is_archived", "style_color", "style_icon", "style_brand", "credit_subtype", "credit_limit", "billing_day", "due_day", "currency", "created_at", "updated_at") SELECT "id", "name", "type", "starting_balance", "balance", "is_archived", "style_color", "style_icon", "style_brand", "credit_subtype", "credit_limit", "billing_day", "due_day", "currency", "created_at", "updated_at" FROM `wallets`;--> statement-breakpoint
DROP TABLE `wallets`;--> statement-breakpoint
ALTER TABLE `__new_wallets` RENAME TO `wallets`;--> statement-breakpoint
CREATE INDEX `wallets_archive_idx` ON `wallets` (`is_archived`);--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`wallet_id` text NOT NULL,
	`destination_wallet_id` text,
	`category_id` text,
	`subcategory_id` text,
	`note` text,
	`date` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`destination_wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`subcategory_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transactions_amount_positive" CHECK("__new_transactions"."amount" > 0),
	CONSTRAINT "transactions_valid_destination" CHECK((
        ("__new_transactions"."type" = 'transfer'
          AND "__new_transactions"."destination_wallet_id" IS NOT NULL
          AND "__new_transactions"."destination_wallet_id" != "__new_transactions"."wallet_id")
        OR
        ("__new_transactions"."type" != 'transfer'
          AND "__new_transactions"."destination_wallet_id" IS NULL)
      )),
	CONSTRAINT "transactions_valid_category" CHECK((
        ("__new_transactions"."type" = 'transfer'
          AND "__new_transactions"."category_id" IS NULL
          AND "__new_transactions"."subcategory_id" IS NULL)
        OR
        ("__new_transactions"."type" IN ('income', 'expense')
          AND "__new_transactions"."category_id" IS NOT NULL)
      ))
);
--> statement-breakpoint
INSERT INTO `__new_transactions`("id", "type", "amount", "wallet_id", "destination_wallet_id", "category_id", "subcategory_id", "note", "date", "created_at", "updated_at") SELECT "id", "type", "amount", "wallet_id", "destination_wallet_id", "category_id", "subcategory_id", "note", "date", "created_at", "updated_at" FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
CREATE INDEX `transactions_wallet_date_idx` ON `transactions` (`wallet_id`,`date`);--> statement-breakpoint
CREATE INDEX `transactions_destination_wallet_idx` ON `transactions` (`destination_wallet_id`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `transactions_subcategory_idx` ON `transactions` (`subcategory_id`);