CREATE TABLE "auth"."adult_removal_cases" (
	"id" uuid PRIMARY KEY NOT NULL,
	"target_account_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"state" text NOT NULL,
	"request_hash" text NOT NULL,
	"scope_hash" text NOT NULL,
	"capture_hash" text NOT NULL,
	"capture_record" jsonb NOT NULL,
	"scope_snapshot" jsonb,
	"captured_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"cancellation_record" jsonb,
	"cancellation_hash" text,
	"cancelled_at" timestamp with time zone,
	"payload_purged_at" timestamp with time zone,
	"payload_purge_operation_id" uuid,
	"payload_purge_reason" text,
	CONSTRAINT "adult_removal_cases_state_ck" CHECK (("auth"."adult_removal_cases"."state"='draft' and "auth"."adult_removal_cases"."cancellation_record" is null and "auth"."adult_removal_cases"."cancellation_hash" is null and "auth"."adult_removal_cases"."cancelled_at" is null) or ("auth"."adult_removal_cases"."state"='cancelled' and "auth"."adult_removal_cases"."cancellation_record" is not null and "auth"."adult_removal_cases"."cancellation_hash" is not null and "auth"."adult_removal_cases"."cancelled_at" is not null)),
	CONSTRAINT "adult_removal_cases_hash_ck" CHECK ("auth"."adult_removal_cases"."request_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_removal_cases"."scope_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_removal_cases"."capture_hash" ~ '^[a-f0-9]{64}$' and ("auth"."adult_removal_cases"."cancellation_hash" is null or "auth"."adult_removal_cases"."cancellation_hash" ~ '^[a-f0-9]{64}$')),
	CONSTRAINT "adult_removal_cases_dates_ck" CHECK (isfinite("auth"."adult_removal_cases"."captured_at") and isfinite("auth"."adult_removal_cases"."expires_at") and "auth"."adult_removal_cases"."expires_at"="auth"."adult_removal_cases"."captured_at"+interval '720 hours' and ("auth"."adult_removal_cases"."cancelled_at" is null or (isfinite("auth"."adult_removal_cases"."cancelled_at") and "auth"."adult_removal_cases"."cancelled_at">="auth"."adult_removal_cases"."captured_at"))),
	CONSTRAINT "adult_removal_cases_json_ck" CHECK (jsonb_typeof("auth"."adult_removal_cases"."capture_record")='object' and ("auth"."adult_removal_cases"."scope_snapshot" is null or jsonb_typeof("auth"."adult_removal_cases"."scope_snapshot")='object') and ("auth"."adult_removal_cases"."cancellation_record" is null or jsonb_typeof("auth"."adult_removal_cases"."cancellation_record")='object')),
	CONSTRAINT "adult_removal_cases_payload_ck" CHECK (("auth"."adult_removal_cases"."scope_snapshot" is not null and "auth"."adult_removal_cases"."payload_purged_at" is null and "auth"."adult_removal_cases"."payload_purge_operation_id" is null and "auth"."adult_removal_cases"."payload_purge_reason" is null) or ("auth"."adult_removal_cases"."scope_snapshot" is null and "auth"."adult_removal_cases"."payload_purged_at" is not null and isfinite("auth"."adult_removal_cases"."payload_purged_at") and "auth"."adult_removal_cases"."payload_purged_at">="auth"."adult_removal_cases"."expires_at" and "auth"."adult_removal_cases"."payload_purge_operation_id" is not null and "auth"."adult_removal_cases"."payload_purge_reason" is not null and "auth"."adult_removal_cases"."payload_purge_reason"='retention'))
);
--> statement-breakpoint
CREATE INDEX "adult_removal_cases_target_state_idx" ON "auth"."adult_removal_cases" USING btree ("target_account_id","state");--> statement-breakpoint
CREATE INDEX "adult_removal_cases_actor_capture_idx" ON "auth"."adult_removal_cases" USING btree ("actor_id","captured_at","id");--> statement-breakpoint
CREATE INDEX "adult_removal_cases_retention_idx" ON "auth"."adult_removal_cases" USING btree ("expires_at","id") WHERE "auth"."adult_removal_cases"."scope_snapshot" is not null;