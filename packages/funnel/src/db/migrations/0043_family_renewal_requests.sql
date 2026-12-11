CREATE TABLE "funil"."family_renewal_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"charge_id" uuid NOT NULL,
	"subscription_id" uuid NOT NULL,
	"recipient_account_ids" uuid[] NOT NULL,
	"notified_account_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"state" text NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"last_error" text,
	CONSTRAINT "family_renewal_requests_state_ck" CHECK ("funil"."family_renewal_requests"."state" in ('requested','canceled','needs_review')),
	CONSTRAINT "family_renewal_requests_completion_ck" CHECK (("funil"."family_renewal_requests"."state"='canceled')=("funil"."family_renewal_requests"."completed_at" is not null)),
	CONSTRAINT "family_renewal_requests_recipients_ck" CHECK (cardinality("funil"."family_renewal_requests"."recipient_account_ids") between 1 and 2 and array_position("funil"."family_renewal_requests"."recipient_account_ids",null) is null and "funil"."family_renewal_requests"."actor_id"=any("funil"."family_renewal_requests"."recipient_account_ids") and (cardinality("funil"."family_renewal_requests"."recipient_account_ids")=1 or "funil"."family_renewal_requests"."recipient_account_ids"[1]<>"funil"."family_renewal_requests"."recipient_account_ids"[2]) and "funil"."family_renewal_requests"."notified_account_ids"<@"funil"."family_renewal_requests"."recipient_account_ids"),
	CONSTRAINT "family_renewal_requests_attempts_ck" CHECK ("funil"."family_renewal_requests"."attempts">=0),
	CONSTRAINT "family_renewal_requests_lease_ck" CHECK (("funil"."family_renewal_requests"."lease_token" is null)=("funil"."family_renewal_requests"."lease_until" is null)),
	CONSTRAINT "family_renewal_requests_dates_ck" CHECK (isfinite("funil"."family_renewal_requests"."requested_at") and ("funil"."family_renewal_requests"."completed_at" is null or (isfinite("funil"."family_renewal_requests"."completed_at") and "funil"."family_renewal_requests"."completed_at">="funil"."family_renewal_requests"."requested_at")) and ("funil"."family_renewal_requests"."next_attempt_at" is null or (isfinite("funil"."family_renewal_requests"."next_attempt_at") and "funil"."family_renewal_requests"."next_attempt_at">="funil"."family_renewal_requests"."requested_at")) and ("funil"."family_renewal_requests"."lease_until" is null or (isfinite("funil"."family_renewal_requests"."lease_until") and "funil"."family_renewal_requests"."lease_until">"funil"."family_renewal_requests"."requested_at")))
);
--> statement-breakpoint
ALTER TABLE "funil"."family_renewal_requests" ADD CONSTRAINT "family_renewal_requests_order_id_family_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "funil"."family_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funil"."family_renewal_requests" ADD CONSTRAINT "family_renewal_requests_charge_id_order_charges_id_fk" FOREIGN KEY ("charge_id") REFERENCES "funil"."order_charges"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "family_renewal_requests_subscription_uq" ON "funil"."family_renewal_requests" USING btree ("subscription_id");--> statement-breakpoint
CREATE INDEX "family_renewal_requests_family_idx" ON "funil"."family_renewal_requests" USING btree ("family_id","requested_at","id");--> statement-breakpoint
CREATE INDEX "family_renewal_requests_due_idx" ON "funil"."family_renewal_requests" USING btree ("next_attempt_at","id") WHERE "funil"."family_renewal_requests"."next_attempt_at" is not null;