CREATE TABLE `installment_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`name` text NOT NULL,
	`origin` text NOT NULL,
	`purchase_transaction_id` text,
	`opening_adjustment_id` text,
	`upfront_fee_transaction_id` text,
	`principal_amount` integer NOT NULL,
	`total_months` integer NOT NULL,
	`interest_type` text DEFAULT 'none' NOT NULL,
	`interest_value` integer DEFAULT 0 NOT NULL,
	`rate_basis` text,
	`processing_fee` integer DEFAULT 0 NOT NULL,
	`schedule_type` text NOT NULL,
	`billing_mode` text NOT NULL,
	`settled_at` integer,
	`settlement_amount` integer,
	`settlement_transaction_id` text,
	`settlement_fee_transaction_id` text,
	`settlement_adjustment_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`purchase_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`opening_adjustment_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`upfront_fee_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`settlement_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`settlement_fee_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`settlement_adjustment_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "installment_plans_origin_valid" CHECK((
        ("installment_plans"."origin" = 'new'
          AND "installment_plans"."purchase_transaction_id" IS NOT NULL
          AND "installment_plans"."opening_adjustment_id" IS NULL)
        OR
        ("installment_plans"."origin" = 'existing' AND "installment_plans"."purchase_transaction_id" IS NULL)
      )),
	CONSTRAINT "installment_plans_amounts_valid" CHECK("installment_plans"."principal_amount" > 0 AND "installment_plans"."total_months" > 0 AND "installment_plans"."processing_fee" >= 0),
	CONSTRAINT "installment_plans_interest_valid" CHECK((
        ("installment_plans"."interest_type" = 'none' AND "installment_plans"."interest_value" = 0 AND "installment_plans"."rate_basis" IS NULL)
        OR
        ("installment_plans"."interest_type" = 'fixed' AND "installment_plans"."interest_value" >= 0 AND "installment_plans"."rate_basis" IS NULL)
        OR
        ("installment_plans"."interest_type" = 'rate' AND "installment_plans"."interest_value" >= 0 AND "installment_plans"."rate_basis" IS NOT NULL)
      )),
	CONSTRAINT "installment_plans_settlement_valid" CHECK((
        ("installment_plans"."settled_at" IS NOT NULL
          AND "installment_plans"."settlement_amount" IS NOT NULL
          AND "installment_plans"."settlement_amount" >= 0)
        OR
        ("installment_plans"."settled_at" IS NULL
          AND "installment_plans"."settlement_amount" IS NULL
          AND "installment_plans"."settlement_transaction_id" IS NULL
          AND "installment_plans"."settlement_fee_transaction_id" IS NULL
          AND "installment_plans"."settlement_adjustment_id" IS NULL)
      ))
);
--> statement-breakpoint
CREATE INDEX `installment_plans_wallet_idx` ON `installment_plans` (`wallet_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `installment_plans_purchase_idx` ON `installment_plans` (`purchase_transaction_id`);--> statement-breakpoint
CREATE INDEX `installment_plans_opening_idx` ON `installment_plans` (`opening_adjustment_id`);--> statement-breakpoint
CREATE INDEX `installment_plans_upfront_fee_idx` ON `installment_plans` (`upfront_fee_transaction_id`);--> statement-breakpoint
CREATE INDEX `installment_plans_settlement_idx` ON `installment_plans` (`settlement_transaction_id`);--> statement-breakpoint
CREATE INDEX `installment_plans_settlement_fee_idx` ON `installment_plans` (`settlement_fee_transaction_id`);--> statement-breakpoint
CREATE INDEX `installment_plans_settlement_adjustment_idx` ON `installment_plans` (`settlement_adjustment_id`);--> statement-breakpoint
CREATE TABLE `installment_items` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`number` integer NOT NULL,
	`billing_date` integer NOT NULL,
	`due_date` integer,
	`principal_amount` integer NOT NULL,
	`interest_amount` integer DEFAULT 0 NOT NULL,
	`fee_amount` integer DEFAULT 0 NOT NULL,
	`waived_amount` integer DEFAULT 0 NOT NULL,
	`charge_transaction_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `installment_plans`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`charge_transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "installment_items_amounts_valid" CHECK("installment_items"."number" > 0
        AND "installment_items"."principal_amount" >= 0
        AND "installment_items"."interest_amount" >= 0
        AND "installment_items"."fee_amount" >= 0
        AND "installment_items"."principal_amount" + "installment_items"."interest_amount" + "installment_items"."fee_amount" > 0
        AND "installment_items"."waived_amount" >= 0
        AND "installment_items"."waived_amount" <= "installment_items"."principal_amount" + "installment_items"."interest_amount" + "installment_items"."fee_amount")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `installment_items_plan_number_idx` ON `installment_items` (`plan_id`,`number`);--> statement-breakpoint
CREATE INDEX `installment_items_billing_idx` ON `installment_items` (`billing_date`);--> statement-breakpoint
CREATE UNIQUE INDEX `installment_items_charge_idx` ON `installment_items` (`charge_transaction_id`);--> statement-breakpoint
CREATE TABLE `installment_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`transaction_id` text NOT NULL,
	`amount` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `installment_items`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "installment_payments_amount_positive" CHECK("installment_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `installment_payments_item_transaction_idx` ON `installment_payments` (`item_id`,`transaction_id`);--> statement-breakpoint
CREATE INDEX `installment_payments_transaction_idx` ON `installment_payments` (`transaction_id`);