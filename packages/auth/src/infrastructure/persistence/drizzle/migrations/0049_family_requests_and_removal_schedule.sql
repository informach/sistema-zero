CREATE TABLE "auth"."adult_removal_execution" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"attempt_count" integer NOT NULL,
	"last_attempt_at" timestamp with time zone NOT NULL,
	"last_failure_code" text,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	CONSTRAINT "adult_removal_execution_state_ck" CHECK ("auth"."adult_removal_execution"."state" in ('pending','review') and "auth"."adult_removal_execution"."attempt_count" between 1 and 2147483647),
	CONSTRAINT "adult_removal_execution_lease_ck" CHECK (("auth"."adult_removal_execution"."lease_token" is null) = ("auth"."adult_removal_execution"."lease_until" is null) and ("auth"."adult_removal_execution"."lease_until" is null or (isfinite("auth"."adult_removal_execution"."lease_until") and "auth"."adult_removal_execution"."lease_until" > "auth"."adult_removal_execution"."last_attempt_at"))),
	CONSTRAINT "adult_removal_execution_time_ck" CHECK (isfinite("auth"."adult_removal_execution"."next_attempt_at") and isfinite("auth"."adult_removal_execution"."last_attempt_at") and "auth"."adult_removal_execution"."next_attempt_at" >= "auth"."adult_removal_execution"."last_attempt_at"),
	CONSTRAINT "adult_removal_execution_code_ck" CHECK ("auth"."adult_removal_execution"."last_failure_code" is null or "auth"."adult_removal_execution"."last_failure_code" ~ '^[A-Z][A-Z0-9_]{0,95}$')
);
--> statement-breakpoint
CREATE TABLE "auth"."closed_profile_requests" (
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"request_id" uuid NOT NULL,
	"closed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "closed_profile_requests_user_id_kind_request_id_pk" PRIMARY KEY("user_id","kind","request_id"),
	CONSTRAINT "closed_profile_requests_kind_ck" CHECK ("auth"."closed_profile_requests"."kind" in ('create','change'))
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_changes" ADD COLUMN "acknowledged_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth"."profile_creation_intents" ADD COLUMN "acknowledged_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth"."adult_removal_execution" ADD CONSTRAINT "adult_removal_execution_operation_id_adult_removal_operations_id_fk" FOREIGN KEY ("operation_id") REFERENCES "auth"."adult_removal_operations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "adult_removal_execution_due_idx" ON "auth"."adult_removal_execution" USING btree ("state","next_attempt_at");