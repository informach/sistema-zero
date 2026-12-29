ALTER TABLE "members"."canonical_learner_profiles" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD COLUMN "origin_institution_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD COLUMN "origin_registration_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD COLUMN "origin_auth_created_at" timestamp(6) with time zone;--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD CONSTRAINT "canonical_learner_profiles_institution_origin_uq" UNIQUE("profile_id","institution_origin_sha256");--> statement-breakpoint
ALTER TABLE "members"."canonical_learner_profiles" ADD CONSTRAINT "canonical_learner_profiles_provenance_ck" CHECK ((
      ("members"."canonical_learner_profiles"."creator_account_snapshot_id" is not null and "members"."canonical_learner_profiles"."origin_institution_id" is null and
        "members"."canonical_learner_profiles"."origin_registration_id" is null and "members"."canonical_learner_profiles"."origin_auth_created_at" is null and "members"."canonical_learner_profiles"."institution_origin_sha256" is null)
      or ("members"."canonical_learner_profiles"."creator_account_snapshot_id" is null and "members"."canonical_learner_profiles"."origin_institution_id" is not null and
        "members"."canonical_learner_profiles"."origin_registration_id" is not null and "members"."canonical_learner_profiles"."origin_auth_created_at" is not null and
        isfinite("members"."canonical_learner_profiles"."origin_auth_created_at") and "members"."canonical_learner_profiles"."origin_auth_created_at"<="members"."canonical_learner_profiles"."created_at" and
        "members"."canonical_learner_profiles"."institution_origin_sha256"=encode(sha256(convert_to(concat_ws(chr(10),'institution-learning-origin-v1',
          "members"."canonical_learner_profiles"."origin_institution_id"::text,"members"."canonical_learner_profiles"."origin_registration_id"::text,
          to_char("members"."canonical_learner_profiles"."origin_auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'))
    ) is true);