ALTER TABLE "members"."learning_lesson_subjects" DROP CONSTRAINT "learning_lesson_subjects_subject_id_lesson_id_pk";--> statement-breakpoint
ALTER TABLE "members"."gallery_copy_attempts" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_attempts" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ADD CONSTRAINT "learning_lesson_subjects_subject_kind_subject_id_lesson_id_pk" PRIMARY KEY("subject_kind","subject_id","lesson_id");--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ADD CONSTRAINT "learning_course_ratings_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ADD CONSTRAINT "learning_lesson_subjects_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ADD CONSTRAINT "learning_saved_courses_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."gallery_copy_attempts" ADD CONSTRAINT "gallery_copy_attempts_adult_creator_ck" CHECK ("members"."gallery_copy_attempts"."subject_kind"<>'adult_account' or "members"."gallery_copy_attempts"."account_id" is not null);--> statement-breakpoint
ALTER TABLE "members"."learning_attempts" ADD CONSTRAINT "learning_attempts_adult_creator_ck" CHECK ("members"."learning_attempts"."subject_kind"<>'adult_account' or "members"."learning_attempts"."account_id" is not null);--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ADD CONSTRAINT "learning_course_ratings_institution_origin_ck" CHECK ((
      ("members"."learning_course_ratings"."creator_account_snapshot_id" is not null and "members"."learning_course_ratings"."institution_profile_id" is null and "members"."learning_course_ratings"."institution_origin_sha256" is null)
      or ("members"."learning_course_ratings"."subject_kind"='learner_profile' and "members"."learning_course_ratings"."creator_account_snapshot_id" is null and
        "members"."learning_course_ratings"."institution_profile_id"="members"."learning_course_ratings"."subject_id" and "members"."learning_course_ratings"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_subjects" ADD CONSTRAINT "learning_lesson_subjects_institution_origin_ck" CHECK ((
      ("members"."learning_lesson_subjects"."creator_account_snapshot_id" is not null and "members"."learning_lesson_subjects"."institution_profile_id" is null and "members"."learning_lesson_subjects"."institution_origin_sha256" is null)
      or ("members"."learning_lesson_subjects"."subject_kind"='learner_profile' and "members"."learning_lesson_subjects"."creator_account_snapshot_id" is null and
        "members"."learning_lesson_subjects"."institution_profile_id"="members"."learning_lesson_subjects"."subject_id" and "members"."learning_lesson_subjects"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ADD CONSTRAINT "learning_saved_courses_institution_origin_ck" CHECK ((
      ("members"."learning_saved_courses"."creator_account_snapshot_id" is not null and "members"."learning_saved_courses"."institution_profile_id" is null and "members"."learning_saved_courses"."institution_origin_sha256" is null)
      or ("members"."learning_saved_courses"."subject_kind"='learner_profile' and "members"."learning_saved_courses"."creator_account_snapshot_id" is null and
        "members"."learning_saved_courses"."institution_profile_id"="members"."learning_saved_courses"."subject_id" and "members"."learning_saved_courses"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" ADD CONSTRAINT "lesson_block_progress_adult_creator_ck" CHECK ("members"."lesson_block_progress"."subject_kind"<>'adult_account' or "members"."lesson_block_progress"."account_id" is not null);--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" ADD CONSTRAINT "lesson_navigation_adult_creator_ck" CHECK ("members"."lesson_navigation"."subject_kind"<>'adult_account' or "members"."lesson_navigation"."account_id" is not null);--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" ADD CONSTRAINT "lesson_section_progress_adult_creator_ck" CHECK ("members"."lesson_section_progress"."subject_kind"<>'adult_account' or "members"."lesson_section_progress"."account_id" is not null);--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" ADD CONSTRAINT "studio_lesson_bindings_adult_creator_ck" CHECK ("members"."studio_lesson_bindings"."subject_kind"<>'adult_account' or "members"."studio_lesson_bindings"."account_id" is not null);