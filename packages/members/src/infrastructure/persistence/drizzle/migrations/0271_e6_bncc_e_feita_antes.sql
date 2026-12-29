CREATE TABLE "members"."lesson_curriculum_refs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lesson_id" uuid NOT NULL,
	"code" varchar(16) NOT NULL,
	"text" varchar(600) NOT NULL,
	"position" smallint NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "lesson_curriculum_refs_code_check" CHECK ("members"."lesson_curriculum_refs"."code" ~ '^(EI|EF|EM)[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$'),
	CONSTRAINT "lesson_curriculum_refs_text_check" CHECK (char_length(btrim("members"."lesson_curriculum_refs"."text")) between 3 and 600),
	CONSTRAINT "lesson_curriculum_refs_position_check" CHECK ("members"."lesson_curriculum_refs"."position" between 0 and 19)
);
--> statement-breakpoint
ALTER TABLE "members"."parent_controls" ADD COLUMN "share_journey_completions_with_school" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_curriculum_refs" ADD CONSTRAINT "lesson_curriculum_refs_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_curriculum_refs_lesson_code_uq" ON "members"."lesson_curriculum_refs" USING btree ("lesson_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_curriculum_refs_lesson_position_uq" ON "members"."lesson_curriculum_refs" USING btree ("lesson_id","position");