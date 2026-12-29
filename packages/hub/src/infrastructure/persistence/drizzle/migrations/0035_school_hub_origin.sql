ALTER TABLE "hub"."general_content_subjects" DROP CONSTRAINT "general_content_subjects_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_seen" DROP CONSTRAINT "general_moderation_seen_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."learning_publication_subjects" DROP CONSTRAINT "learning_publication_subjects_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" DROP CONSTRAINT "mutes_bans_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."reactions" DROP CONSTRAINT "reactions_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."read_state" DROP CONSTRAINT "read_state_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."general_content_subjects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_seen" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "hub"."learning_publication_subjects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "hub"."general_content_subjects" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_seen" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."learning_publication_subjects" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD COLUMN "subject_provenance" jsonb;--> statement-breakpoint
ALTER TABLE "hub"."general_content_subjects" ADD CONSTRAINT "general_content_subjects_owner_ck" CHECK (((("hub"."general_content_subjects"."subject_kind" is null and "hub"."general_content_subjects"."creator_account_snapshot_id" is null and "hub"."general_content_subjects"."subject_created_at" is null and "hub"."general_content_subjects"."subject_provenance" is null)
      or ("hub"."general_content_subjects"."subject_kind"='adult_account' and "hub"."general_content_subjects"."creator_account_snapshot_id"="hub"."general_content_subjects"."subject_id" and "hub"."general_content_subjects"."creator_account_snapshot_id" is not null and "hub"."general_content_subjects"."subject_created_at" is null and "hub"."general_content_subjects"."subject_provenance" is null)
      or ("hub"."general_content_subjects"."subject_kind"='learner_profile' and "hub"."general_content_subjects"."subject_created_at" is not null and "hub"."general_content_subjects"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."general_content_subjects"."creator_account_snapshot_id" is not null and "hub"."general_content_subjects"."subject_provenance" is null)
          or ("hub"."general_content_subjects"."creator_account_snapshot_id" is null and "hub"."general_content_subjects"."subject_provenance" is not null
            and jsonb_typeof("hub"."general_content_subjects"."subject_provenance")='object'
            and "hub"."general_content_subjects"."subject_provenance"->>'kind'='institution'
            and ("hub"."general_content_subjects"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."general_content_subjects"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."general_content_subjects"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_seen" ADD CONSTRAINT "general_moderation_seen_owner_ck" CHECK (((("hub"."general_moderation_seen"."subject_kind" is null and "hub"."general_moderation_seen"."creator_account_snapshot_id" is null and "hub"."general_moderation_seen"."subject_created_at" is null and "hub"."general_moderation_seen"."subject_provenance" is null)
      or ("hub"."general_moderation_seen"."subject_kind"='adult_account' and "hub"."general_moderation_seen"."creator_account_snapshot_id"="hub"."general_moderation_seen"."subject_id" and "hub"."general_moderation_seen"."creator_account_snapshot_id" is not null and "hub"."general_moderation_seen"."subject_created_at" is null and "hub"."general_moderation_seen"."subject_provenance" is null)
      or ("hub"."general_moderation_seen"."subject_kind"='learner_profile' and "hub"."general_moderation_seen"."subject_created_at" is not null and "hub"."general_moderation_seen"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."general_moderation_seen"."creator_account_snapshot_id" is not null and "hub"."general_moderation_seen"."subject_provenance" is null)
          or ("hub"."general_moderation_seen"."creator_account_snapshot_id" is null and "hub"."general_moderation_seen"."subject_provenance" is not null
            and jsonb_typeof("hub"."general_moderation_seen"."subject_provenance")='object'
            and "hub"."general_moderation_seen"."subject_provenance"->>'kind'='institution'
            and ("hub"."general_moderation_seen"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."general_moderation_seen"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."general_moderation_seen"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;--> statement-breakpoint
ALTER TABLE "hub"."learning_publication_subjects" ADD CONSTRAINT "learning_publication_subjects_owner_ck" CHECK (((("hub"."learning_publication_subjects"."subject_kind" is null and "hub"."learning_publication_subjects"."creator_account_snapshot_id" is null and "hub"."learning_publication_subjects"."learner_profile_created_at" is null and "hub"."learning_publication_subjects"."subject_provenance" is null)
      or ("hub"."learning_publication_subjects"."subject_kind"='adult_account' and "hub"."learning_publication_subjects"."creator_account_snapshot_id"="hub"."learning_publication_subjects"."subject_id" and "hub"."learning_publication_subjects"."creator_account_snapshot_id" is not null and "hub"."learning_publication_subjects"."learner_profile_created_at" is null and "hub"."learning_publication_subjects"."subject_provenance" is null)
      or ("hub"."learning_publication_subjects"."subject_kind"='learner_profile' and "hub"."learning_publication_subjects"."learner_profile_created_at" is not null and "hub"."learning_publication_subjects"."learner_profile_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."learning_publication_subjects"."creator_account_snapshot_id" is not null and "hub"."learning_publication_subjects"."subject_provenance" is null)
          or ("hub"."learning_publication_subjects"."creator_account_snapshot_id" is null and "hub"."learning_publication_subjects"."subject_provenance" is not null
            and jsonb_typeof("hub"."learning_publication_subjects"."subject_provenance")='object'
            and "hub"."learning_publication_subjects"."subject_provenance"->>'kind'='institution'
            and ("hub"."learning_publication_subjects"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."learning_publication_subjects"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."learning_publication_subjects"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD CONSTRAINT "mutes_bans_subject_ck" CHECK (((("hub"."mutes_bans"."subject_kind" is null and "hub"."mutes_bans"."creator_account_snapshot_id" is null and "hub"."mutes_bans"."subject_created_at" is null and "hub"."mutes_bans"."subject_provenance" is null)
      or ("hub"."mutes_bans"."subject_kind"='adult_account' and "hub"."mutes_bans"."creator_account_snapshot_id"="hub"."mutes_bans"."user_id" and "hub"."mutes_bans"."creator_account_snapshot_id" is not null and "hub"."mutes_bans"."subject_created_at" is null and "hub"."mutes_bans"."subject_provenance" is null)
      or ("hub"."mutes_bans"."subject_kind"='learner_profile' and "hub"."mutes_bans"."subject_created_at" is not null and "hub"."mutes_bans"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."mutes_bans"."creator_account_snapshot_id" is not null and "hub"."mutes_bans"."subject_provenance" is null)
          or ("hub"."mutes_bans"."creator_account_snapshot_id" is null and "hub"."mutes_bans"."subject_provenance" is not null
            and jsonb_typeof("hub"."mutes_bans"."subject_provenance")='object'
            and "hub"."mutes_bans"."subject_provenance"->>'kind'='institution'
            and ("hub"."mutes_bans"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."mutes_bans"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."mutes_bans"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD CONSTRAINT "reactions_subject_ck" CHECK (((("hub"."reactions"."subject_kind" is null and "hub"."reactions"."creator_account_snapshot_id" is null and "hub"."reactions"."subject_created_at" is null and "hub"."reactions"."subject_provenance" is null)
      or ("hub"."reactions"."subject_kind"='adult_account' and "hub"."reactions"."creator_account_snapshot_id"="hub"."reactions"."user_id" and "hub"."reactions"."creator_account_snapshot_id" is not null and "hub"."reactions"."subject_created_at" is null and "hub"."reactions"."subject_provenance" is null)
      or ("hub"."reactions"."subject_kind"='learner_profile' and "hub"."reactions"."subject_created_at" is not null and "hub"."reactions"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."reactions"."creator_account_snapshot_id" is not null and "hub"."reactions"."subject_provenance" is null)
          or ("hub"."reactions"."creator_account_snapshot_id" is null and "hub"."reactions"."subject_provenance" is not null
            and jsonb_typeof("hub"."reactions"."subject_provenance")='object'
            and "hub"."reactions"."subject_provenance"->>'kind'='institution'
            and ("hub"."reactions"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."reactions"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."reactions"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD CONSTRAINT "read_state_subject_ck" CHECK (((("hub"."read_state"."subject_kind" is null and "hub"."read_state"."creator_account_snapshot_id" is null and "hub"."read_state"."subject_created_at" is null and "hub"."read_state"."subject_provenance" is null)
      or ("hub"."read_state"."subject_kind"='adult_account' and "hub"."read_state"."creator_account_snapshot_id"="hub"."read_state"."user_id" and "hub"."read_state"."creator_account_snapshot_id" is not null and "hub"."read_state"."subject_created_at" is null and "hub"."read_state"."subject_provenance" is null)
      or ("hub"."read_state"."subject_kind"='learner_profile' and "hub"."read_state"."subject_created_at" is not null and "hub"."read_state"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
        and (("hub"."read_state"."creator_account_snapshot_id" is not null and "hub"."read_state"."subject_provenance" is null)
          or ("hub"."read_state"."creator_account_snapshot_id" is null and "hub"."read_state"."subject_provenance" is not null
            and jsonb_typeof("hub"."read_state"."subject_provenance")='object'
            and "hub"."read_state"."subject_provenance"->>'kind'='institution'
            and ("hub"."read_state"."subject_provenance"->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."read_state"."subject_provenance"->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and ("hub"."read_state"."subject_provenance"-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)) NOT VALID;