CREATE TABLE "payments"."entitlement_source_heads" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" bigint NOT NULL,
	"consumer_id" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_source_heads_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "entitlement_source_head_version" CHECK ("payments"."entitlement_source_heads"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "entitlement_source_head_hashes" CHECK ("payments"."entitlement_source_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "payments"."entitlement_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "payments"."entitlement_source_snapshots" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" bigint NOT NULL,
	"consumer_id" text NOT NULL,
	"event_id" uuid NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"body" jsonb NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_source_snapshots_source_kind_source_id_source_version_pk" PRIMARY KEY("source_kind","source_id","source_version"),
	CONSTRAINT "entitlement_source_snapshots_event_id_unique" UNIQUE("event_id"),
	CONSTRAINT "entitlement_source_snapshot_kind" CHECK ("payments"."entitlement_source_snapshots"."source_kind" in ('payment','subscription')),
	CONSTRAINT "entitlement_source_snapshot_version" CHECK ("payments"."entitlement_source_snapshots"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "entitlement_source_snapshot_hashes" CHECK ("payments"."entitlement_source_snapshots"."content_hash" ~ '^[a-f0-9]{64}$' and "payments"."entitlement_source_snapshots"."snapshot_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_source_snapshot_body" CHECK ((jsonb_typeof("payments"."entitlement_source_snapshots"."body")='object' and "payments"."entitlement_source_snapshots"."body"->'version'='1'::jsonb and octet_length("payments"."entitlement_source_snapshots"."body"::text)<=3145728) is true),
	CONSTRAINT "entitlement_source_snapshot_time" CHECK (isfinite("payments"."entitlement_source_snapshots"."captured_at"))
);
--> statement-breakpoint
CREATE TABLE "payments"."paid_period_recovery" (
	"payment_id" uuid PRIMARY KEY NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paid_period_recovery_attempts" CHECK ("payments"."paid_period_recovery"."attempts" between 0 and 2147483647),
	CONSTRAINT "paid_period_recovery_dates" CHECK (isfinite("payments"."paid_period_recovery"."created_at") and isfinite("payments"."paid_period_recovery"."next_attempt_at"))
);
--> statement-breakpoint
CREATE TABLE "payments"."provider_notification_recheck_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text NOT NULL,
	"request_id" uuid NOT NULL,
	"receipt_id" uuid NOT NULL,
	"expected_version" bigint NOT NULL,
	"requested_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_notification_recheck_actor_check" CHECK (length("payments"."provider_notification_recheck_audit"."actor_id") between 1 and 128 and "payments"."provider_notification_recheck_audit"."actor_id" !~ '[^!-~]'),
	CONSTRAINT "provider_notification_recheck_versions_check" CHECK ("payments"."provider_notification_recheck_audit"."expected_version">0 and "payments"."provider_notification_recheck_audit"."requested_version"="payments"."provider_notification_recheck_audit"."expected_version"+1),
	CONSTRAINT "provider_notification_recheck_date_check" CHECK (isfinite("payments"."provider_notification_recheck_audit"."created_at"))
);
--> statement-breakpoint
CREATE TABLE "payments"."provider_notification_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"target_kind" text DEFAULT 'TOKEN' NOT NULL,
	"token" text,
	"pix_txid" text,
	"requested_version" bigint DEFAULT 1 NOT NULL,
	"completed_version" bigint DEFAULT 0 NOT NULL,
	"leased_version" bigint,
	"lease_id" uuid,
	"lease_until" timestamp with time zone,
	"next_attempt_at" timestamp with time zone DEFAULT now(),
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_outcome" text,
	"last_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_attempt_at" timestamp with time zone,
	"last_finished_at" timestamp with time zone,
	CONSTRAINT "provider_notification_identity_check" CHECK (length("payments"."provider_notification_requests"."provider") between 1 and 64 and (("payments"."provider_notification_requests"."target_kind" = 'TOKEN' and "payments"."provider_notification_requests"."token" is not null and "payments"."provider_notification_requests"."pix_txid" is null and length("payments"."provider_notification_requests"."token") between 1 and 256 and "payments"."provider_notification_requests"."token" ~ '^[a-zA-Z0-9_-]+$') or ("payments"."provider_notification_requests"."target_kind" = 'PIX' and "payments"."provider_notification_requests"."token" is null and "payments"."provider_notification_requests"."pix_txid" is not null and length("payments"."provider_notification_requests"."pix_txid") between 26 and 35 and "payments"."provider_notification_requests"."pix_txid" ~ '^[a-zA-Z0-9]+$'))),
	CONSTRAINT "provider_notification_versions_check" CHECK ("payments"."provider_notification_requests"."requested_version" > 0 and "payments"."provider_notification_requests"."completed_version" >= 0 and "payments"."provider_notification_requests"."completed_version" <= "payments"."provider_notification_requests"."requested_version"),
	CONSTRAINT "provider_notification_lease_check" CHECK (("payments"."provider_notification_requests"."lease_id" is null and "payments"."provider_notification_requests"."lease_until" is null and "payments"."provider_notification_requests"."leased_version" is null) or ("payments"."provider_notification_requests"."lease_id" is not null and "payments"."provider_notification_requests"."lease_until" is not null and "payments"."provider_notification_requests"."leased_version" is not null and "payments"."provider_notification_requests"."leased_version" > "payments"."provider_notification_requests"."completed_version" and "payments"."provider_notification_requests"."leased_version" <= "payments"."provider_notification_requests"."requested_version")),
	CONSTRAINT "provider_notification_completed_check" CHECK ("payments"."provider_notification_requests"."completed_version" < "payments"."provider_notification_requests"."requested_version" or ("payments"."provider_notification_requests"."next_attempt_at" is null and "payments"."provider_notification_requests"."lease_id" is null)),
	CONSTRAINT "provider_notification_attempts_check" CHECK ("payments"."provider_notification_requests"."attempts" >= 0),
	CONSTRAINT "provider_notification_outcome_check" CHECK (("payments"."provider_notification_requests"."last_outcome" is null and "payments"."provider_notification_requests"."last_reason" is null) or ("payments"."provider_notification_requests"."last_outcome" is not null and (("payments"."provider_notification_requests"."last_outcome" = 'COMPLETE' and "payments"."provider_notification_requests"."last_reason" is null) or ("payments"."provider_notification_requests"."last_outcome" in ('RETRY','REVIEW') and "payments"."provider_notification_requests"."last_reason" is not null)))),
	CONSTRAINT "provider_notification_reason_check" CHECK ("payments"."provider_notification_requests"."last_reason" is null or "payments"."provider_notification_requests"."last_reason" in ('SOURCE_MISSING', 'CREATION_NOT_STARTED', 'SOURCE_CHANGED', 'PROVIDER_MISMATCH', 'SOURCE_READ_EXPIRED', 'PROVIDER_EVIDENCE_INVALID', 'REFERENCE_CONFLICT', 'SOURCE_NOT_READY', 'EVENT_BUSY', 'LOCAL_FAILURE', 'PROVIDER_UNAVAILABLE', 'SUBSCRIPTION_HANDLER_UNAVAILABLE', 'AMOUNT_MISMATCH', 'REFUND_REQUIRES_REVIEW', 'TOO_MANY_ENTRIES')),
	CONSTRAINT "provider_notification_dates_check" CHECK (isfinite("payments"."provider_notification_requests"."created_at") and isfinite("payments"."provider_notification_requests"."updated_at") and isfinite("payments"."provider_notification_requests"."last_received_at") and ("payments"."provider_notification_requests"."next_attempt_at" is null or isfinite("payments"."provider_notification_requests"."next_attempt_at")) and ("payments"."provider_notification_requests"."lease_until" is null or isfinite("payments"."provider_notification_requests"."lease_until")) and ("payments"."provider_notification_requests"."last_attempt_at" is null or isfinite("payments"."provider_notification_requests"."last_attempt_at")) and ("payments"."provider_notification_requests"."last_finished_at" is null or isfinite("payments"."provider_notification_requests"."last_finished_at")))
);
--> statement-breakpoint
DROP INDEX "payments"."payments_provider_payment_idx";--> statement-breakpoint
DROP INDEX "payments"."subscriptions_provider_sub_idx";--> statement-breakpoint
ALTER TABLE "payments"."payments" ADD COLUMN "provider_creation" jsonb;--> statement-breakpoint
ALTER TABLE "payments"."payments" ADD COLUMN "reconciliation_attempted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments"."subscriptions" ADD COLUMN "initial_payment_id" uuid;--> statement-breakpoint
ALTER TABLE "payments"."subscriptions" ADD COLUMN "initial_provider_payment_id" text;--> statement-breakpoint
ALTER TABLE "payments"."subscriptions" ADD COLUMN "provider_creation" jsonb;--> statement-breakpoint
ALTER TABLE "payments"."entitlement_source_heads" ADD CONSTRAINT "entitlement_source_heads_source_kind_source_id_source_version_entitlement_source_snapshots_source_kind_source_id_source_version_fk" FOREIGN KEY ("source_kind","source_id","source_version") REFERENCES "payments"."entitlement_source_snapshots"("source_kind","source_id","source_version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments"."paid_period_recovery" ADD CONSTRAINT "paid_period_recovery_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "payments"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paid_period_recovery_due_idx" ON "payments"."paid_period_recovery" USING btree ("next_attempt_at","payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "provider_notification_recheck_request_uq" ON "payments"."provider_notification_recheck_audit" USING btree ("actor_id","request_id");--> statement-breakpoint
CREATE INDEX "provider_notification_recheck_receipt_idx" ON "payments"."provider_notification_recheck_audit" USING btree ("receipt_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "provider_notification_token_uq" ON "payments"."provider_notification_requests" USING btree ("provider","token");--> statement-breakpoint
CREATE UNIQUE INDEX "provider_notification_pix_uq" ON "payments"."provider_notification_requests" USING btree ("provider","pix_txid");--> statement-breakpoint
CREATE INDEX "provider_notification_due_idx" ON "payments"."provider_notification_requests" USING btree ("next_attempt_at","id") WHERE "payments"."provider_notification_requests"."completed_version" < "payments"."provider_notification_requests"."requested_version" and "payments"."provider_notification_requests"."next_attempt_at" is not null;--> statement-breakpoint
ALTER TABLE "payments"."subscriptions" ADD CONSTRAINT "subscriptions_initial_payment_id_payments_id_fk" FOREIGN KEY ("initial_payment_id") REFERENCES "payments"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_payment_uq" ON "payments"."payments" USING btree ("provider","provider_payment_id") WHERE "payments"."payments"."provider_payment_id" is not null;--> statement-breakpoint
CREATE INDEX "payments_creation_review_idx" ON "payments"."payments" USING btree ("created_at","id") WHERE "payments"."payments"."provider_creation"->>'state' in ('EXECUTING','UNKNOWN');--> statement-breakpoint
CREATE INDEX "payments_reconciliation_due_idx" ON "payments"."payments" USING btree (greatest("updated_at", coalesce("reconciliation_attempted_at", "updated_at")),"id") WHERE "payments"."payments"."status" = 'PENDING';--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_initial_payment_uq" ON "payments"."subscriptions" USING btree ("initial_payment_id") WHERE "payments"."subscriptions"."initial_payment_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_initial_provider_payment_uq" ON "payments"."subscriptions" USING btree ("provider","initial_provider_payment_id") WHERE "payments"."subscriptions"."initial_provider_payment_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_provider_sub_uq" ON "payments"."subscriptions" USING btree ("provider","provider_subscription_id") WHERE "payments"."subscriptions"."provider_subscription_id" is not null;--> statement-breakpoint
CREATE INDEX "subscriptions_creation_review_idx" ON "payments"."subscriptions" USING btree ("created_at","id") WHERE "payments"."subscriptions"."provider_creation"->>'state' in ('EXECUTING','UNKNOWN');