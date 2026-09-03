ALTER TABLE "orders" ADD COLUMN "ship_suburb" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "bobgo_order_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "bobgo_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "bobgo_error" text;--> statement-breakpoint
CREATE INDEX "orders_bobgo_pending_idx" ON "orders" ("status","bobgo_synced_at");