CREATE TABLE "funil"."order_cycles" (
	"payment_id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"charge_id" uuid NOT NULL,
	"paid_at" timestamp with time zone NOT NULL,
	"state" text NOT NULL,
	"period" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "order_cycles_state_check" CHECK ("funil"."order_cycles"."state" in ('verified', 'awaiting_period')),
	CONSTRAINT "order_cycles_period_check" CHECK (("funil"."order_cycles"."state" = 'verified') = ("funil"."order_cycles"."period" is not null and jsonb_typeof("funil"."order_cycles"."period") = 'object'))
);
--> statement-breakpoint
ALTER TABLE "funil"."family_orders" DROP CONSTRAINT "family_orders_credit_state_check";--> statement-breakpoint
ALTER TABLE "funil"."order_fundings" DROP CONSTRAINT "order_fundings_source_check";--> statement-breakpoint
ALTER TABLE "funil"."fulfillment_operations" ADD COLUMN "cycle_payment_id" uuid;--> statement-breakpoint
ALTER TABLE "funil"."order_charges" ADD COLUMN "attempted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "funil"."purchased_components" ADD COLUMN "review_reason" text;--> statement-breakpoint
CREATE INDEX "order_cycles_order_idx" ON "funil"."order_cycles" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "order_cycles_state_idx" ON "funil"."order_cycles" USING btree ("state","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "fulfillment_operations_payment_uq" ON "funil"."fulfillment_operations" USING btree ("order_id","component_id","cycle_payment_id") WHERE "funil"."fulfillment_operations"."cycle_payment_id" is not null;--> statement-breakpoint
ALTER TABLE "funil"."family_orders" ADD CONSTRAINT "family_orders_credit_state_check" CHECK ("funil"."family_orders"."credit_state" in ('none', 'pending', 'reserved', 'applied', 'released'));--> statement-breakpoint
ALTER TABLE "funil"."order_fundings" ADD CONSTRAINT "order_fundings_source_check" CHECK (("funil"."order_fundings"."source_kind" = 'payment' and "funil"."order_fundings"."charge_id" is not null) or ("funil"."order_fundings"."source_kind" = 'credit' and "funil"."order_fundings"."charge_id" is null and ("funil"."order_fundings"."state" <> 'confirmed' or "funil"."order_fundings"."credit_application_id" is not null)));