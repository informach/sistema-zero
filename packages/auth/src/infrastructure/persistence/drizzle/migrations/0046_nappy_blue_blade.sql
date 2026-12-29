CREATE TABLE "auth"."adult_removal_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"case_id" uuid NOT NULL,
	"target_account_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"capture_hash" text NOT NULL,
	"scope_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"purpose_hash" text NOT NULL,
	"confirmation_record" jsonb NOT NULL,
	"confirmed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_removal_operations_target_ck" CHECK ("auth"."adult_removal_operations"."target_account_id" <> "auth"."adult_removal_operations"."actor_id"),
	CONSTRAINT "adult_removal_operations_hash_ck" CHECK ("auth"."adult_removal_operations"."capture_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_removal_operations"."scope_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_removal_operations"."request_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_removal_operations"."purpose_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "adult_removal_operations_record_ck" CHECK (jsonb_typeof("auth"."adult_removal_operations"."confirmation_record")='object' and isfinite("auth"."adult_removal_operations"."confirmed_at"))
);
--> statement-breakpoint
ALTER TABLE "auth"."adult_removal_cases" DROP CONSTRAINT "adult_removal_cases_state_ck";--> statement-breakpoint
ALTER TABLE "auth"."adult_removal_operations" ADD CONSTRAINT "adult_removal_operations_case_fk" FOREIGN KEY ("case_id") REFERENCES "auth"."adult_removal_cases"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "adult_removal_operations_case_uq" ON "auth"."adult_removal_operations" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "adult_removal_operations_target_uq" ON "auth"."adult_removal_operations" USING btree ("target_account_id");--> statement-breakpoint
ALTER TABLE "auth"."adult_removal_cases" ADD CONSTRAINT "adult_removal_cases_state_ck" CHECK (("auth"."adult_removal_cases"."state" in ('draft','confirmed') and "auth"."adult_removal_cases"."cancellation_record" is null and "auth"."adult_removal_cases"."cancellation_hash" is null and "auth"."adult_removal_cases"."cancelled_at" is null) or ("auth"."adult_removal_cases"."state"='cancelled' and "auth"."adult_removal_cases"."cancellation_record" is not null and "auth"."adult_removal_cases"."cancellation_hash" is not null and "auth"."adult_removal_cases"."cancelled_at" is not null));