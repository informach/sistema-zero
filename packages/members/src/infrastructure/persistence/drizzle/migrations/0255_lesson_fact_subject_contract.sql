DROP INDEX "members"."course_ratings_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."course_ratings_user_course_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_block_progress_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_completions_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_completions_user_lesson_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_material_downloads_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_navigation_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_progress_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_progress_user_lesson_uq";--> statement-breakpoint
DROP INDEX "members"."lesson_section_progress_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."studio_lesson_bindings_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."studio_submissions_subject_key_uq";--> statement-breakpoint
DROP INDEX "members"."studio_submissions_user_block_uq";--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" DROP CONSTRAINT "lesson_block_progress_user_id_block_id_pk";--> statement-breakpoint
ALTER TABLE "members"."lesson_material_downloads" DROP CONSTRAINT "lesson_material_downloads_lesson_id_attachment_id_user_id_pk";--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" DROP CONSTRAINT "lesson_navigation_user_id_lesson_id_pk";--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" DROP CONSTRAINT "lesson_section_progress_user_id_lesson_id_section_id_pk";--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" DROP CONSTRAINT "studio_lesson_bindings_user_id_block_id_pk";--> statement-breakpoint
ALTER TABLE "members"."course_ratings" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."gallery_copy_attempts" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_attempts" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_completions" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_evidence" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_material_downloads" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_progress" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."quiz_attempts" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."studio_submissions" ALTER COLUMN "subject_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" ADD CONSTRAINT "lesson_block_progress_subject_pk" PRIMARY KEY("user_id","subject_kind","block_id");--> statement-breakpoint
ALTER TABLE "members"."lesson_material_downloads" ADD CONSTRAINT "lesson_material_downloads_subject_pk" PRIMARY KEY("lesson_id","attachment_id","user_id","subject_kind");--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" ADD CONSTRAINT "lesson_navigation_subject_pk" PRIMARY KEY("user_id","subject_kind","lesson_id");--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" ADD CONSTRAINT "lesson_section_progress_subject_pk" PRIMARY KEY("user_id","subject_kind","lesson_id","section_id");--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" ADD CONSTRAINT "studio_lesson_bindings_subject_pk" PRIMARY KEY("user_id","subject_kind","block_id");--> statement-breakpoint
CREATE UNIQUE INDEX "course_ratings_user_subject_course_uq" ON "members"."course_ratings" USING btree ("user_id","subject_kind","course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_completions_user_subject_lesson_uq" ON "members"."lesson_completions" USING btree ("user_id","subject_kind","lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_progress_user_subject_lesson_uq" ON "members"."lesson_progress" USING btree ("user_id","subject_kind","lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "studio_submissions_user_subject_block_uq" ON "members"."studio_submissions" USING btree ("user_id","subject_kind","block_id");