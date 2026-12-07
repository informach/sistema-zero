CREATE TABLE "funil"."workshop_cancellation_refunds" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"cohort_id" uuid NOT NULL,
	"canceled_at" timestamp with time zone NOT NULL,
	"state" text NOT NULL,
	"lines" jsonb NOT NULL,
	"note" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"retry_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "workshop_cancellation_refunds_state_check" CHECK ("funil"."workshop_cancellation_refunds"."state" in ('refunding', 'refunded', 'review')),
	CONSTRAINT "workshop_cancellation_refunds_lines_check" CHECK (jsonb_typeof("funil"."workshop_cancellation_refunds"."lines") = 'array' and jsonb_array_length("funil"."workshop_cancellation_refunds"."lines") > 0),
	CONSTRAINT "workshop_cancellation_refunds_attempts_check" CHECK ("funil"."workshop_cancellation_refunds"."attempts" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "workshop_cancellation_refunds_component_uq" ON "funil"."workshop_cancellation_refunds" USING btree ("order_id","component_id");--> statement-breakpoint
CREATE INDEX "workshop_cancellation_refunds_due_idx" ON "funil"."workshop_cancellation_refunds" USING btree ("retry_at") WHERE "funil"."workshop_cancellation_refunds"."state" = 'refunding';