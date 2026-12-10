DROP INDEX "members"."teacher_threads_context_uq";--> statement-breakpoint
DROP INDEX "members"."xp_events_user_source_uq";--> statement-breakpoint
CREATE UNIQUE INDEX "teacher_threads_audience_context_uq" ON "members"."teacher_threads" USING btree ("user_id","audience","context_type","context_ref") WHERE "members"."teacher_threads"."context_type" <> 'general';--> statement-breakpoint
CREATE UNIQUE INDEX "xp_events_user_audience_source_uq" ON "members"."xp_events" USING btree ("user_id","audience","source_type","source_id");