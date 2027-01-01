ALTER TABLE `installment_plans` ADD `cancelled_at` integer;--> statement-breakpoint
ALTER TABLE `installment_plans` ADD `down_payment_transaction_id` text;--> statement-breakpoint
ALTER TABLE `installment_items` ADD `original_billing_date` integer;--> statement-breakpoint
ALTER TABLE `installment_items` ADD `original_due_date` integer;