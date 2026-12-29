CREATE UNIQUE INDEX "course_ratings_subject_key_uq" ON "members"."course_ratings" USING btree ("subject_kind","user_id","course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_block_progress_subject_key_uq" ON "members"."lesson_block_progress" USING btree ("subject_kind","user_id","block_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_completions_subject_key_uq" ON "members"."lesson_completions" USING btree ("subject_kind","user_id","lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_material_downloads_subject_key_uq" ON "members"."lesson_material_downloads" USING btree ("subject_kind","user_id","lesson_id","attachment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_navigation_subject_key_uq" ON "members"."lesson_navigation" USING btree ("subject_kind","user_id","lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_progress_subject_key_uq" ON "members"."lesson_progress" USING btree ("subject_kind","user_id","lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_section_progress_subject_key_uq" ON "members"."lesson_section_progress" USING btree ("subject_kind","user_id","lesson_id","section_id");--> statement-breakpoint
CREATE UNIQUE INDEX "studio_lesson_bindings_subject_key_uq" ON "members"."studio_lesson_bindings" USING btree ("subject_kind","user_id","block_id");--> statement-breakpoint
CREATE UNIQUE INDEX "studio_submissions_subject_key_uq" ON "members"."studio_submissions" USING btree ("subject_kind","user_id","block_id");