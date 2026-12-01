CREATE TABLE "members"."canonical_learner_profiles" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "canonical_learner_profiles_dates_ck" CHECK ("members"."canonical_learner_profiles"."deleted_at" is null or "members"."canonical_learner_profiles"."deleted_at" >= "members"."canonical_learner_profiles"."created_at")
);
--> statement-breakpoint
CREATE TABLE "members"."learner_materialization_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"first_policy_version" integer,
	"completed_at" timestamp with time zone,
	CONSTRAINT "learner_materialization_operations_hash_ck" CHECK ("members"."learner_materialization_operations"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "learner_materialization_operations_completion_ck" CHECK (("members"."learner_materialization_operations"."first_policy_version" is null and "members"."learner_materialization_operations"."completed_at" is null) or ("members"."learner_materialization_operations"."first_policy_version" is not null and "members"."learner_materialization_operations"."first_policy_version" >= 1 and "members"."learner_materialization_operations"."completed_at" is not null and "members"."learner_materialization_operations"."completed_at" >= "members"."learner_materialization_operations"."created_at"))
);
--> statement-breakpoint
ALTER TABLE "members"."learner_materialization_operations" ADD CONSTRAINT "learner_materialization_operations_profile_id_canonical_learner_profiles_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "members"."canonical_learner_profiles"("profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "canonical_learner_profiles_creator_idx" ON "members"."canonical_learner_profiles" USING btree ("creator_account_snapshot_id");