CREATE TABLE "funil"."workshop_withdrawals" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"cohort_id" uuid NOT NULL,
	"group_booking_id" uuid NOT NULL,
	"state" text NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"lines" jsonb NOT NULL,
	"note" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"retry_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "workshop_withdrawals_state_check" CHECK ("funil"."workshop_withdrawals"."state" in ('requested', 'refunding', 'refunded', 'review')),
	CONSTRAINT "workshop_withdrawals_lines_check" CHECK (jsonb_typeof("funil"."workshop_withdrawals"."lines") = 'array' and ("funil"."workshop_withdrawals"."state" <> 'requested' or jsonb_array_length("funil"."workshop_withdrawals"."lines") = 0)),
	CONSTRAINT "workshop_withdrawals_released_check" CHECK (("funil"."workshop_withdrawals"."state" = 'requested') = ("funil"."workshop_withdrawals"."withdrawn_at" is null)),
	CONSTRAINT "workshop_withdrawals_attempts_check" CHECK ("funil"."workshop_withdrawals"."attempts" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "workshop_withdrawals_component_uq" ON "funil"."workshop_withdrawals" USING btree ("order_id","component_id");--> statement-breakpoint
CREATE INDEX "workshop_withdrawals_account_idx" ON "funil"."workshop_withdrawals" USING btree ("account_id","created_at");--> statement-breakpoint
CREATE INDEX "workshop_withdrawals_due_idx" ON "funil"."workshop_withdrawals" USING btree ("retry_at") WHERE "funil"."workshop_withdrawals"."state" in ('requested', 'refunding');