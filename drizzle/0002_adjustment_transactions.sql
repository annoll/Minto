PRAGMA foreign_keys=OFF;--> statement-breakpoint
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
	CONSTRAINT "transactions_amount_valid" CHECK((
        ("__new_transactions"."type" = 'adjustment' AND "__new_transactions"."amount" != 0)
        OR
        ("__new_transactions"."type" != 'adjustment' AND "__new_transactions"."amount" > 0)
      )),
	CONSTRAINT "transactions_valid_destination" CHECK((
        ("__new_transactions"."type" = 'transfer'
          AND "__new_transactions"."destination_wallet_id" IS NOT NULL
          AND "__new_transactions"."destination_wallet_id" != "__new_transactions"."wallet_id")
        OR
        ("__new_transactions"."type" != 'transfer'
          AND "__new_transactions"."destination_wallet_id" IS NULL)
      )),
	CONSTRAINT "transactions_valid_category" CHECK((
        ("__new_transactions"."type" IN ('transfer', 'adjustment')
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
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_wallet_date_idx` ON `transactions` (`wallet_id`,`date`);--> statement-breakpoint
CREATE INDEX `transactions_destination_wallet_idx` ON `transactions` (`destination_wallet_id`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `transactions_subcategory_idx` ON `transactions` (`subcategory_id`);