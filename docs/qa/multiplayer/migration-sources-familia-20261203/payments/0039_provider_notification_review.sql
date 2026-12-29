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
CREATE UNIQUE INDEX "provider_notification_recheck_request_uq" ON "payments"."provider_notification_recheck_audit" USING btree ("actor_id","request_id");--> statement-breakpoint
CREATE INDEX "provider_notification_recheck_receipt_idx" ON "payments"."provider_notification_recheck_audit" USING btree ("receipt_id","created_at");--> statement-breakpoint
CREATE INDEX "payments_creation_review_idx" ON "payments"."payments" USING btree ("created_at","id") WHERE "payments"."payments"."provider_creation"->>'state' in ('EXECUTING','UNKNOWN');--> statement-breakpoint
CREATE INDEX "subscriptions_creation_review_idx" ON "payments"."subscriptions" USING btree ("created_at","id") WHERE "payments"."subscriptions"."provider_creation"->>'state' in ('EXECUTING','UNKNOWN');