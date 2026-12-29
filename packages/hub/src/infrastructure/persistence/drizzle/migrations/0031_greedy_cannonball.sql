CREATE TABLE "hub"."learning_publication_subjects" (
	"target_kind" text NOT NULL,
	"target_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"learner_profile_created_at" text,
	"course_id" uuid NOT NULL,
	"accepted_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_publication_subjects_target_kind_target_id_pk" PRIMARY KEY("target_kind","target_id"),
	CONSTRAINT "learning_publication_subjects_target_ck" CHECK ("hub"."learning_publication_subjects"."target_kind" in ('thread','reservation')),
	CONSTRAINT "learning_publication_subjects_owner_ck" CHECK (("hub"."learning_publication_subjects"."subject_kind"='adult_account' and "hub"."learning_publication_subjects"."subject_id"="hub"."learning_publication_subjects"."creator_account_snapshot_id" and "hub"."learning_publication_subjects"."learner_profile_created_at" is null) or ("hub"."learning_publication_subjects"."subject_kind"='learner_profile' and "hub"."learning_publication_subjects"."learner_profile_created_at" is not null and "hub"."learning_publication_subjects"."learner_profile_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'))
);
--> statement-breakpoint
CREATE INDEX "learning_publication_subjects_owner_idx" ON "hub"."learning_publication_subjects" USING btree ("subject_kind","subject_id");