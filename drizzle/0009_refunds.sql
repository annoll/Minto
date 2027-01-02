CREATE TABLE `refund_items` (
	`id` text PRIMARY KEY NOT NULL,
	`refund_id` text NOT NULL,
	`item_id` text NOT NULL,
	`principal_amount` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`refund_id`) REFERENCES `refunds`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`item_id`) REFERENCES `installment_items`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "refund_items_amount_positive" CHECK("refund_items"."principal_amount" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `refund_items_refund_item_idx` ON `refund_items` (`refund_id`,`item_id`);--> statement-breakpoint
CREATE INDEX `refund_items_item_idx` ON `refund_items` (`item_id`);--> statement-breakpoint
CREATE TABLE `refunds` (
	`id` text PRIMARY KEY NOT NULL,
	`purchase_transaction_id` text NOT NULL,
	`amount` integer NOT NULL,
	`destination_wallet_id` text NOT NULL,
	`date` integer NOT NULL,
	`note` text,
	`debt_transaction_id` text,
	`wallet_transaction_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`purchase_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`destination_wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`debt_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`wallet_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "refunds_amount_positive" CHECK("refunds"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `refunds_purchase_idx` ON `refunds` (`purchase_transaction_id`);--> statement-breakpoint
CREATE INDEX `refunds_date_idx` ON `refunds` (`date`);--> statement-breakpoint
CREATE INDEX `refunds_debt_idx` ON `refunds` (`debt_transaction_id`);--> statement-breakpoint
CREATE INDEX `refunds_wallet_tx_idx` ON `refunds` (`wallet_transaction_id`);--> statement-breakpoint
ALTER TABLE `installment_items` ADD `refunded_principal` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `installment_items` ADD `refunded_interest` integer DEFAULT 0 NOT NULL;