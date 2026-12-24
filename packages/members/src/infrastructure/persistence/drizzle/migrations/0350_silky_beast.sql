CREATE TABLE "members"."payment_refunds" (
	"payment_id" text PRIMARY KEY NOT NULL,
	"subscription_id" text,
	"period_starts_at" timestamp with time zone,
	"period_ends_at" timestamp with time zone,
	"recorded_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."purchase_refunds" (
	"fulfillment_operation_id" uuid PRIMARY KEY NOT NULL,
	"source_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"period_starts_at" timestamp with time zone NOT NULL,
	"period_ends_at" timestamp with time zone,
	"effect" text NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "purchase_refunds_effect_check" CHECK ("members"."purchase_refunds"."effect" in ('revoked', 'cut', 'unchanged', 'not_delivered', 'needs_review'))
);
--> statement-breakpoint
CREATE INDEX "purchase_refunds_source_idx" ON "members"."purchase_refunds" USING btree ("source_id");