ALTER TABLE "members"."activity_attempts" DROP CONSTRAINT "activity_attempts_owner_check";--> statement-breakpoint
ALTER TABLE "members"."certificates_issued" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_conversations" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when creator_account_id is null and origin_kind <> 'institution_assignment' then profile_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."certificates_issued" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."certificates_issued" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."learning_conversations" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when creator_account_snapshot_id is null then subject_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."learning_conversations" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."certificates_issued" ADD CONSTRAINT "certificates_issued_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_conversations" ADD CONSTRAINT "learning_conversations_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_institution_origin_ck" CHECK ((
      (("members"."activity_attempts"."origin_kind"='institution_assignment' or "members"."activity_attempts"."creator_account_id" is not null) and "members"."activity_attempts"."institution_profile_id" is null and "members"."activity_attempts"."institution_origin_sha256" is null)
      or ("members"."activity_attempts"."origin_kind"<>'institution_assignment' and "members"."activity_attempts"."creator_account_id" is null and "members"."activity_attempts"."institution_profile_id"="members"."activity_attempts"."profile_id" and "members"."activity_attempts"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_owner_check" CHECK (("members"."activity_attempts"."origin_kind" = 'institution_assignment' or ("members"."activity_attempts"."family_id" is not null and ("members"."activity_attempts"."creator_account_id" is not null or "members"."activity_attempts"."institution_origin_sha256" is not null))) is true);--> statement-breakpoint
ALTER TABLE "members"."certificates_issued" ADD CONSTRAINT "certificates_issued_institution_origin_ck" CHECK ((
      ("members"."certificates_issued"."account_id" is not null and "members"."certificates_issued"."institution_profile_id" is null and "members"."certificates_issued"."institution_origin_sha256" is null)
      or ("members"."certificates_issued"."subject_kind"='learner_profile' and "members"."certificates_issued"."account_id" is null and
        "members"."certificates_issued"."institution_profile_id"="members"."certificates_issued"."user_id" and "members"."certificates_issued"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."learning_conversations" ADD CONSTRAINT "learning_conversations_institution_origin_ck" CHECK ((
      ("members"."learning_conversations"."creator_account_snapshot_id" is not null and "members"."learning_conversations"."institution_profile_id" is null and "members"."learning_conversations"."institution_origin_sha256" is null)
      or ("members"."learning_conversations"."subject_kind"='learner_profile' and "members"."learning_conversations"."creator_account_snapshot_id" is null and
        "members"."learning_conversations"."institution_profile_id"="members"."learning_conversations"."subject_id" and "members"."learning_conversations"."institution_origin_sha256" is not null)
    ) is true);