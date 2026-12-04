ALTER TABLE "orders" ADD COLUMN "stitch_checkout_key" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_stitch_checkout_key_key" UNIQUE("stitch_checkout_key");--> statement-breakpoint
CREATE INDEX "orders_gateway_reference_idx" ON "orders" ("gateway","gateway_reference");