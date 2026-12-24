CREATE TABLE "funil"."payment_refunds" (
	"id" text PRIMARY KEY NOT NULL,
	"payment_id" text NOT NULL,
	"kind" text NOT NULL,
	"flow" text,
	"state" text NOT NULL,
	"reason" text,
	"details" jsonb,
	"recorded_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "payment_refunds_kind_check" CHECK ("funil"."payment_refunds"."kind" in ('full', 'partial')),
	CONSTRAINT "payment_refunds_flow_check" CHECK ("funil"."payment_refunds"."flow" is null or "funil"."payment_refunds"."flow" in ('family_order', 'lead', 'unknown')),
	CONSTRAINT "payment_refunds_state_check" CHECK ("funil"."payment_refunds"."state" in ('pending', 'applied', 'review', 'not_found'))
);
--> statement-breakpoint
CREATE INDEX "payment_refunds_payment_idx" ON "funil"."payment_refunds" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "payment_refunds_review_idx" ON "funil"."payment_refunds" USING btree ("state","recorded_at");