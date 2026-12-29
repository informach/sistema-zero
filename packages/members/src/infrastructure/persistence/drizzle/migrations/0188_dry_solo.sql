CREATE TABLE "members"."learning_lesson_subjects" (
	"subject_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_lesson_subjects_subject_id_lesson_id_pk" PRIMARY KEY("subject_id","lesson_id"),
	CONSTRAINT "learning_lesson_subjects_kind_ck" CHECK ("members"."learning_lesson_subjects"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "learning_lesson_subjects_adult_provenance_ck" CHECK ("members"."learning_lesson_subjects"."subject_kind" <> 'adult_account' or "members"."learning_lesson_subjects"."subject_id" = "members"."learning_lesson_subjects"."creator_account_snapshot_id")
);
