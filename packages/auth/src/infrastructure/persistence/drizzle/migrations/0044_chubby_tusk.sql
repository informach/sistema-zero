CREATE TABLE "auth"."profile_admission_attempts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"authority_ref" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" integer NOT NULL,
	"allocation_id" uuid NOT NULL,
	"reservation_operation_id" uuid NOT NULL,
	"cancellation_operation_id" uuid NOT NULL,
	"materialization_operation_id" uuid NOT NULL,
	"predecessor_id" uuid,
	"state" text NOT NULL,
	"cancel_action" text,
	"failure_code" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_admission_attempts_identity_uq" UNIQUE("id","profile_id"),
	CONSTRAINT "profile_admission_attempts_allocation_uq" UNIQUE("allocation_id"),
	CONSTRAINT "profile_admission_attempts_reservation_uq" UNIQUE("reservation_operation_id"),
	CONSTRAINT "profile_admission_attempts_cancellation_uq" UNIQUE("cancellation_operation_id"),
	CONSTRAINT "profile_admission_attempts_materialization_uq" UNIQUE("materialization_operation_id"),
	CONSTRAINT "profile_admission_attempts_successor_uq" UNIQUE("predecessor_id"),
	CONSTRAINT "profile_admission_attempts_state_ck" CHECK ("auth"."profile_admission_attempts"."state" in ('pending','waiting_predecessor','cancelling','needs_action','cancelled','admitted')),
	CONSTRAINT "profile_admission_attempts_versions_ck" CHECK ("auth"."profile_admission_attempts"."version" > 0 and "auth"."profile_admission_attempts"."source_version" > 0),
	CONSTRAINT "profile_admission_attempts_kind_ck" CHECK ("auth"."profile_admission_attempts"."source_kind" in ('purchase','institution_contract','institution_link','scholarship','manual','legacy','work_continuity')),
	CONSTRAINT "profile_admission_attempts_cancel_ck" CHECK (("auth"."profile_admission_attempts"."state" = 'cancelling' and "auth"."profile_admission_attempts"."cancel_action" is not null and "auth"."profile_admission_attempts"."cancel_action" in ('cancel','replace','regularize')) or ("auth"."profile_admission_attempts"."state" <> 'cancelling' and "auth"."profile_admission_attempts"."cancel_action" is null)),
	CONSTRAINT "profile_admission_attempts_operations_ck" CHECK ("auth"."profile_admission_attempts"."reservation_operation_id" <> "auth"."profile_admission_attempts"."cancellation_operation_id" and "auth"."profile_admission_attempts"."reservation_operation_id" <> "auth"."profile_admission_attempts"."materialization_operation_id" and "auth"."profile_admission_attempts"."cancellation_operation_id" <> "auth"."profile_admission_attempts"."materialization_operation_id"),
	CONSTRAINT "profile_admission_attempts_predecessor_ck" CHECK ("auth"."profile_admission_attempts"."predecessor_id" is null or "auth"."profile_admission_attempts"."predecessor_id" <> "auth"."profile_admission_attempts"."id")
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_admission_changes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"attempt_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_admission_changes_request_uq" UNIQUE("user_id","request_id"),
	CONSTRAINT "profile_admission_changes_hash_ck" CHECK ("auth"."profile_admission_changes"."request_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_admissions" ADD COLUMN "current_attempt_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_attempts" ADD CONSTRAINT "profile_admission_attempts_profile_id_profile_creation_intents_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profile_creation_intents"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_attempts" ADD CONSTRAINT "profile_admission_attempts_predecessor_fk" FOREIGN KEY ("predecessor_id","profile_id") REFERENCES "auth"."profile_admission_attempts"("id","profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_attempts" ADD CONSTRAINT "profile_admission_attempts_authority_fk" FOREIGN KEY ("authority_ref","profile_id","user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_changes" ADD CONSTRAINT "profile_admission_changes_attempt_fk" FOREIGN KEY ("attempt_id","profile_id") REFERENCES "auth"."profile_admission_attempts"("id","profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_admissions" ADD CONSTRAINT "profile_admissions_current_attempt_fk" FOREIGN KEY ("current_attempt_id","profile_id") REFERENCES "auth"."profile_admission_attempts"("id","profile_id") ON DELETE restrict ON UPDATE no action;