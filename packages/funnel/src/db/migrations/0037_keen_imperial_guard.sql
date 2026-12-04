CREATE TABLE "funil"."recurring_riders" (
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"base_order_id" uuid NOT NULL,
	"base_component_id" uuid NOT NULL,
	"base_charge_id" uuid NOT NULL,
	"monthly_cents" integer NOT NULL,
	"state" text NOT NULL,
	"joined_at" timestamp with time zone,
	"left_at" timestamp with time zone,
	"leave_requested_at" timestamp with time zone,
	"pending_change" jsonb,
	"change_seq" integer DEFAULT 0 NOT NULL,
	"note" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"retry_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "recurring_riders_pk" PRIMARY KEY("order_id","component_id"),
	CONSTRAINT "recurring_riders_state_check" CHECK ("funil"."recurring_riders"."state" in ('joining', 'active', 'leaving', 'ended', 'review')),
	CONSTRAINT "recurring_riders_monthly_check" CHECK ("funil"."recurring_riders"."monthly_cents" > 0),
	CONSTRAINT "recurring_riders_seq_check" CHECK ("funil"."recurring_riders"."change_seq" >= 0 and "funil"."recurring_riders"."attempts" >= 0),
	CONSTRAINT "recurring_riders_joined_check" CHECK ("funil"."recurring_riders"."state" not in ('active', 'leaving') or "funil"."recurring_riders"."joined_at" is not null),
	CONSTRAINT "recurring_riders_ended_check" CHECK (("funil"."recurring_riders"."state" = 'ended') = ("funil"."recurring_riders"."left_at" is not null)),
	CONSTRAINT "recurring_riders_pending_check" CHECK ("funil"."recurring_riders"."pending_change" is null or ("funil"."recurring_riders"."state" in ('joining', 'leaving') and jsonb_typeof("funil"."recurring_riders"."pending_change") = 'object'))
);
--> statement-breakpoint
CREATE INDEX "recurring_riders_family_idx" ON "funil"."recurring_riders" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "recurring_riders_base_order_idx" ON "funil"."recurring_riders" USING btree ("base_order_id");--> statement-breakpoint
CREATE INDEX "recurring_riders_base_charge_idx" ON "funil"."recurring_riders" USING btree ("base_charge_id");--> statement-breakpoint
CREATE INDEX "recurring_riders_due_idx" ON "funil"."recurring_riders" USING btree ("retry_at") WHERE "funil"."recurring_riders"."state" in ('joining', 'leaving');