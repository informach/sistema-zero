CREATE TABLE "payments"."provider_notification_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"token" text NOT NULL,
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
	CONSTRAINT "provider_notification_identity_check" CHECK (length("payments"."provider_notification_requests"."provider") between 1 and 64 and length("payments"."provider_notification_requests"."token") between 1 and 256 and "payments"."provider_notification_requests"."token" ~ '^[a-zA-Z0-9_-]+$'),
	CONSTRAINT "provider_notification_versions_check" CHECK ("payments"."provider_notification_requests"."requested_version" > 0 and "payments"."provider_notification_requests"."completed_version" >= 0 and "payments"."provider_notification_requests"."completed_version" <= "payments"."provider_notification_requests"."requested_version"),
	CONSTRAINT "provider_notification_lease_check" CHECK (("payments"."provider_notification_requests"."lease_id" is null and "payments"."provider_notification_requests"."lease_until" is null and "payments"."provider_notification_requests"."leased_version" is null) or ("payments"."provider_notification_requests"."lease_id" is not null and "payments"."provider_notification_requests"."lease_until" is not null and "payments"."provider_notification_requests"."leased_version" is not null and "payments"."provider_notification_requests"."leased_version" > "payments"."provider_notification_requests"."completed_version" and "payments"."provider_notification_requests"."leased_version" <= "payments"."provider_notification_requests"."requested_version")),
	CONSTRAINT "provider_notification_completed_check" CHECK ("payments"."provider_notification_requests"."completed_version" < "payments"."provider_notification_requests"."requested_version" or ("payments"."provider_notification_requests"."next_attempt_at" is null and "payments"."provider_notification_requests"."lease_id" is null)),
	CONSTRAINT "provider_notification_attempts_check" CHECK ("payments"."provider_notification_requests"."attempts" >= 0),
	CONSTRAINT "provider_notification_outcome_check" CHECK (("payments"."provider_notification_requests"."last_outcome" is null and "payments"."provider_notification_requests"."last_reason" is null) or ("payments"."provider_notification_requests"."last_outcome" is not null and (("payments"."provider_notification_requests"."last_outcome" = 'COMPLETE' and "payments"."provider_notification_requests"."last_reason" is null) or ("payments"."provider_notification_requests"."last_outcome" in ('RETRY','REVIEW') and "payments"."provider_notification_requests"."last_reason" is not null)))),
	CONSTRAINT "provider_notification_reason_check" CHECK ("payments"."provider_notification_requests"."last_reason" is null or "payments"."provider_notification_requests"."last_reason" in ('SOURCE_MISSING', 'CREATION_NOT_STARTED', 'SOURCE_CHANGED', 'PROVIDER_MISMATCH', 'SOURCE_READ_EXPIRED', 'PROVIDER_EVIDENCE_INVALID', 'REFERENCE_CONFLICT', 'SOURCE_NOT_READY', 'EVENT_BUSY', 'LOCAL_FAILURE', 'PROVIDER_UNAVAILABLE', 'SUBSCRIPTION_HANDLER_UNAVAILABLE', 'AMOUNT_MISMATCH', 'REFUND_REQUIRES_REVIEW', 'TOO_MANY_ENTRIES')),
	CONSTRAINT "provider_notification_dates_check" CHECK (isfinite("payments"."provider_notification_requests"."created_at") and isfinite("payments"."provider_notification_requests"."updated_at") and isfinite("payments"."provider_notification_requests"."last_received_at") and ("payments"."provider_notification_requests"."next_attempt_at" is null or isfinite("payments"."provider_notification_requests"."next_attempt_at")) and ("payments"."provider_notification_requests"."lease_until" is null or isfinite("payments"."provider_notification_requests"."lease_until")) and ("payments"."provider_notification_requests"."last_attempt_at" is null or isfinite("payments"."provider_notification_requests"."last_attempt_at")) and ("payments"."provider_notification_requests"."last_finished_at" is null or isfinite("payments"."provider_notification_requests"."last_finished_at")))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "provider_notification_token_uq" ON "payments"."provider_notification_requests" USING btree ("provider","token");--> statement-breakpoint
CREATE INDEX "provider_notification_due_idx" ON "payments"."provider_notification_requests" USING btree ("next_attempt_at","id") WHERE "payments"."provider_notification_requests"."completed_version" < "payments"."provider_notification_requests"."requested_version" and "payments"."provider_notification_requests"."next_attempt_at" is not null;