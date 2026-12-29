ALTER TABLE "members"."creation_subject_generations" DROP CONSTRAINT "creation_subject_generations_hash_check";--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" DROP CONSTRAINT "lesson_creation_intents_correlation_ck";--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_molda_objects" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."numbered_creation_intents" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD CONSTRAINT "canonical_learner_profiles_institution_generation_uq" UNIQUE("profile_id","institution_origin_sha256","origin_auth_created_at");--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD CONSTRAINT "creation_subject_generations_storage_origin_uq" UNIQUE("subject_kind","subject_id","storage_origin_key");--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD CONSTRAINT "creation_subject_generations_storage_generation_uq" UNIQUE("subject_kind","subject_id","storage_origin_key","auth_created_at");--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ADD CONSTRAINT "lesson_creation_intents_storage_object_origin_uq" UNIQUE("subject_kind","subject_id","storage_origin_key","auth_created_at","operation_id","tool","block_id","revision","ticket_hash");--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD CONSTRAINT "creation_subject_generations_origin_ck" CHECK ((
      ("members"."creation_subject_generations"."creator_account_snapshot_id" is not null and "members"."creation_subject_generations"."institution_origin_sha256" is null)
      or ("members"."creation_subject_generations"."subject_kind"='learner_profile' and "members"."creation_subject_generations"."creator_account_snapshot_id" is null and "members"."creation_subject_generations"."institution_origin_sha256" ~ '^[0-9a-f]{64}$')
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD CONSTRAINT "creation_subject_generations_hash_check" CHECK (("members"."creation_subject_generations"."generation_hash"=encode(sha256(convert_to(case when "members"."creation_subject_generations"."creator_account_snapshot_id" is null then jsonb_build_array(
      'creation-subject-generation-institution-v1',"members"."creation_subject_generations"."subject_kind","members"."creation_subject_generations"."subject_id","members"."creation_subject_generations"."institution_origin_sha256",
      to_char("members"."creation_subject_generations"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
      ) else jsonb_build_array(
      'creation-subject-generation-v1',"members"."creation_subject_generations"."subject_kind","members"."creation_subject_generations"."subject_id","members"."creation_subject_generations"."creator_account_snapshot_id",
      to_char("members"."creation_subject_generations"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    ) end::text,'UTF8')),'hex') and "members"."creation_subject_generations"."source_frame_sha256" ~ '^[0-9a-f]{64}$') is true);--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ADD CONSTRAINT "lesson_creation_intents_correlation_ck" CHECK ((
    "members"."lesson_creation_intents"."ticket"->>'protocol'='lesson-creation-intent-v1' and "members"."lesson_creation_intents"."ticket"->>'operationId'="members"."lesson_creation_intents"."operation_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'tool'="members"."lesson_creation_intents"."tool" and "members"."lesson_creation_intents"."ticket"->>'blockId'="members"."lesson_creation_intents"."block_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'revision'="members"."lesson_creation_intents"."revision"::text and "members"."lesson_creation_intents"."ticket"->>'requestHash'="members"."lesson_creation_intents"."request_hash"
    and "members"."lesson_creation_intents"."ticket"->'curriculum'->>'blockId'="members"."lesson_creation_intents"."block_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'generationCreatedAt'=to_char("members"."lesson_creation_intents"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    and "members"."lesson_creation_intents"."ticket"->'identity'->>'kind'="members"."lesson_creation_intents"."subject_kind"
    and (case when "members"."lesson_creation_intents"."subject_kind"='adult_account' then "members"."lesson_creation_intents"."ticket"->'identity'->>'accountId'="members"."lesson_creation_intents"."subject_id"::text
      else "members"."lesson_creation_intents"."ticket"->'identity'->>'profileId'="members"."lesson_creation_intents"."subject_id"::text and ("members"."lesson_creation_intents"."ticket"->'identity'->>'creatorAccountSnapshotId' is not distinct from "members"."lesson_creation_intents"."creator_account_snapshot_id"::text)
        and ("members"."lesson_creation_intents"."creator_account_snapshot_id" is not null or (jsonb_typeof("members"."lesson_creation_intents"."ticket"->'identity'->'provenance')='object' and "members"."lesson_creation_intents"."ticket"->'identity'->'provenance'->>'kind'='institution')) end)
    and "members"."lesson_creation_intents"."request"->>'operationId'="members"."lesson_creation_intents"."operation_id"::text and "members"."lesson_creation_intents"."request"->>'tool'="members"."lesson_creation_intents"."tool"
    and "members"."lesson_creation_intents"."request"->>'blockId'="members"."lesson_creation_intents"."block_id"::text
  ) is true);