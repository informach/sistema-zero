CREATE TABLE "funil"."family_subscription_closures" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"charge_id" uuid NOT NULL,
	"subscription_id" uuid NOT NULL,
	"source_status" text NOT NULL,
	"cancellation_origin" text,
	"observed_at" timestamp with time zone NOT NULL,
	"recipient_account_ids" uuid[],
	"notified_account_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"completed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"last_error" text,
	CONSTRAINT "family_subscription_closures_source_ck" CHECK ("funil"."family_subscription_closures"."source_status" in ('canceled','expired') and ("funil"."family_subscription_closures"."cancellation_origin" is null or length("funil"."family_subscription_closures"."cancellation_origin") between 1 and 100)),
	CONSTRAINT "family_subscription_closures_recipients_ck" CHECK (("funil"."family_subscription_closures"."recipient_account_ids" is null or (cardinality("funil"."family_subscription_closures"."recipient_account_ids") between 0 and 2 and array_position("funil"."family_subscription_closures"."recipient_account_ids",null) is null and (cardinality("funil"."family_subscription_closures"."recipient_account_ids")<>2 or "funil"."family_subscription_closures"."recipient_account_ids"[1]<>"funil"."family_subscription_closures"."recipient_account_ids"[2]))) and cardinality("funil"."family_subscription_closures"."notified_account_ids") between 0 and 2 and array_position("funil"."family_subscription_closures"."notified_account_ids",null) is null and (cardinality("funil"."family_subscription_closures"."notified_account_ids")<>2 or "funil"."family_subscription_closures"."notified_account_ids"[1]<>"funil"."family_subscription_closures"."notified_account_ids"[2]) and (("funil"."family_subscription_closures"."recipient_account_ids" is null and cardinality("funil"."family_subscription_closures"."notified_account_ids")=0) or coalesce("funil"."family_subscription_closures"."notified_account_ids"<@"funil"."family_subscription_closures"."recipient_account_ids",false))),
	CONSTRAINT "family_subscription_closures_queue_ck" CHECK (("funil"."family_subscription_closures"."completed_at" is not null)=coalesce("funil"."family_subscription_closures"."recipient_account_ids"<@"funil"."family_subscription_closures"."notified_account_ids",false) and ("funil"."family_subscription_closures"."next_attempt_at" is null)=("funil"."family_subscription_closures"."completed_at" is not null)),
	CONSTRAINT "family_subscription_closures_lease_ck" CHECK (("funil"."family_subscription_closures"."lease_token" is null)=("funil"."family_subscription_closures"."lease_until" is null)),
	CONSTRAINT "family_subscription_closures_attempts_ck" CHECK ("funil"."family_subscription_closures"."attempts">=0),
	CONSTRAINT "family_subscription_closures_dates_ck" CHECK (isfinite("funil"."family_subscription_closures"."observed_at") and ("funil"."family_subscription_closures"."completed_at" is null or (isfinite("funil"."family_subscription_closures"."completed_at") and "funil"."family_subscription_closures"."completed_at">="funil"."family_subscription_closures"."observed_at")) and ("funil"."family_subscription_closures"."next_attempt_at" is null or (isfinite("funil"."family_subscription_closures"."next_attempt_at") and "funil"."family_subscription_closures"."next_attempt_at">="funil"."family_subscription_closures"."observed_at")) and ("funil"."family_subscription_closures"."lease_until" is null or (isfinite("funil"."family_subscription_closures"."lease_until") and "funil"."family_subscription_closures"."lease_until">"funil"."family_subscription_closures"."observed_at")))
);
--> statement-breakpoint
ALTER TABLE "funil"."family_subscription_closures" ADD CONSTRAINT "family_subscription_closures_order_id_family_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "funil"."family_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funil"."family_subscription_closures" ADD CONSTRAINT "family_subscription_closures_charge_id_order_charges_id_fk" FOREIGN KEY ("charge_id") REFERENCES "funil"."order_charges"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "family_subscription_closures_subscription_uq" ON "funil"."family_subscription_closures" USING btree ("subscription_id");--> statement-breakpoint
CREATE INDEX "family_subscription_closures_due_idx" ON "funil"."family_subscription_closures" USING btree ("next_attempt_at","id") WHERE "funil"."family_subscription_closures"."next_attempt_at" is not null;