ALTER TABLE "members"."subject_domain_origins" DROP CONSTRAINT "subject_domain_origins_proof_ck";--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" DROP CONSTRAINT "subject_domain_origins_purpose_ck";--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" DROP CONSTRAINT "subject_domain_origins_hash_ck";--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" DROP CONSTRAINT "subject_domain_origins_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."avatar_configs" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."morada_houses" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."room_state" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."avatar_configs" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."avatar_configs" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."morada_houses" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."morada_houses" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."room_state" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."room_state" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD COLUMN "storage_origin_key" text GENERATED ALWAYS AS (coalesce("creator_account_snapshot_id"::text,'institution')) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD COLUMN "origin_institution_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD COLUMN "origin_registration_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."avatar_configs" ADD CONSTRAINT "avatar_configs_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."morada_houses" ADD CONSTRAINT "morada_houses_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."room_state" ADD CONSTRAINT "room_state_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_institution_fk" FOREIGN KEY ("subject_id","institution_origin_sha256","auth_created_at") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256","origin_auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key","auth_created_at") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" DROP CONSTRAINT "subject_domain_origins_pk";
--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_pk" PRIMARY KEY("subject_kind","subject_id","storage_origin_key","auth_created_at","domain");--> statement-breakpoint
ALTER TABLE "members"."avatar_configs" ADD CONSTRAINT "avatar_configs_institution_origin_ck" CHECK ((
      ("members"."avatar_configs"."account_id" is not null and "members"."avatar_configs"."institution_profile_id" is null and "members"."avatar_configs"."institution_origin_sha256" is null)
      or ("members"."avatar_configs"."audience"='kids' and "members"."avatar_configs"."account_id" is null and
        "members"."avatar_configs"."institution_profile_id"="members"."avatar_configs"."user_id" and "members"."avatar_configs"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."morada_houses" ADD CONSTRAINT "morada_houses_institution_origin_ck" CHECK ((
      ("members"."morada_houses"."account_id" is not null and "members"."morada_houses"."institution_profile_id" is null and "members"."morada_houses"."institution_origin_sha256" is null)
      or ("members"."morada_houses"."audience"='kids' and "members"."morada_houses"."account_id" is null and
        "members"."morada_houses"."institution_profile_id"="members"."morada_houses"."user_id" and "members"."morada_houses"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."room_state" ADD CONSTRAINT "room_state_institution_origin_ck" CHECK ((
      ("members"."room_state"."account_id" is not null and "members"."room_state"."institution_profile_id" is null and "members"."room_state"."institution_origin_sha256" is null)
      or ("members"."room_state"."audience"='kids' and "members"."room_state"."account_id" is null and
        "members"."room_state"."institution_profile_id"="members"."room_state"."user_id" and "members"."room_state"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_institution_ck" CHECK ((
      ("members"."subject_domain_origins"."creator_account_snapshot_id" is not null and "members"."subject_domain_origins"."origin_institution_id" is null and "members"."subject_domain_origins"."origin_registration_id" is null and "members"."subject_domain_origins"."institution_origin_sha256" is null)
      or ("members"."subject_domain_origins"."subject_kind"='learner_profile' and "members"."subject_domain_origins"."creator_account_snapshot_id" is null and "members"."subject_domain_origins"."origin_kind"='empty_initialization'
        and "members"."subject_domain_origins"."origin_institution_id" is not null and "members"."subject_domain_origins"."origin_registration_id" is not null
        and "members"."subject_domain_origins"."institution_origin_sha256"=encode(sha256(convert_to(concat_ws(chr(10),'institution-learning-origin-v1',"members"."subject_domain_origins"."origin_institution_id"::text,"members"."subject_domain_origins"."origin_registration_id"::text,to_char("members"."subject_domain_origins"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'))
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_proof_ck" CHECK ((
    ("members"."subject_domain_origins"."origin_kind"='empty_initialization' and "members"."subject_domain_origins"."source_kind" in ('current_learning_actor','school_learning_scope_v1','guardian_subject_context_v1','learner_materialization_v2','own_parent_learning_v1','own_parent_lesson_creation_v1')
      and "members"."subject_domain_origins"."review_receipt_ref" is null and "members"."subject_domain_origins"."review_receipt_hash" is null and "members"."subject_domain_origins"."review_disposition" is null)
    or ("members"."subject_domain_origins"."origin_kind"='historical_review' and "members"."subject_domain_origins"."source_kind"='subject_generation_review_v1'
      and "members"."subject_domain_origins"."review_receipt_ref" is not null and "members"."subject_domain_origins"."review_receipt_hash" is not null and "members"."subject_domain_origins"."review_disposition"='confirmed_for_generation')
  ) is true);--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_purpose_ck" CHECK (("members"."subject_domain_origins"."source_kind"<>'guardian_subject_context_v1' or "members"."subject_domain_origins"."domain"='parent_controls')
    and ("members"."subject_domain_origins"."source_kind"<>'school_learning_scope_v1' or "members"."subject_domain_origins"."subject_kind"='learner_profile')
    and ("members"."subject_domain_origins"."source_kind"<>'learner_materialization_v2' or "members"."subject_domain_origins"."subject_kind"='learner_profile')
    and ("members"."subject_domain_origins"."source_kind"<>'own_parent_learning_v1' or ("members"."subject_domain_origins"."subject_kind"='adult_account' and "members"."subject_domain_origins"."domain" in ('curriculum','learning','certificates','gamification')))
    and ("members"."subject_domain_origins"."source_kind"<>'own_parent_lesson_creation_v1' or ("members"."subject_domain_origins"."subject_kind"='adult_account' and "members"."subject_domain_origins"."domain"='creations')));--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_hash_ck" CHECK ("members"."subject_domain_origins"."source_frame_sha256" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_origins"."domain_snapshot_hash" ~ '^[0-9a-f]{64}$'
    and "members"."subject_domain_origins"."origin_hash"=encode(sha256(convert_to(concat_ws(chr(10),'subject-domain-origin-v1', "members"."subject_domain_origins"."receipt_ref"::text, "members"."subject_domain_origins"."subject_kind", "members"."subject_domain_origins"."subject_id"::text, case when "members"."subject_domain_origins"."creator_account_snapshot_id" is null then 'institution:' || "members"."subject_domain_origins"."origin_institution_id"::text || ':' || "members"."subject_domain_origins"."origin_registration_id"::text else "members"."subject_domain_origins"."creator_account_snapshot_id"::text end, to_char("members"."subject_domain_origins"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), "members"."subject_domain_origins"."domain", "members"."subject_domain_origins"."origin_kind", "members"."subject_domain_origins"."source_kind", "members"."subject_domain_origins"."source_frame_sha256", "members"."subject_domain_origins"."domain_snapshot_hash", coalesce("members"."subject_domain_origins"."review_receipt_ref"::text,'-'), coalesce("members"."subject_domain_origins"."review_receipt_hash",'-'), coalesce("members"."subject_domain_origins"."review_disposition",'-'), to_char("members"."subject_domain_origins"."accepted_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'));