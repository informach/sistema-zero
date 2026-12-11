CREATE TABLE "members"."lesson_learner_notes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"section_id" uuid,
	"kind" text NOT NULL,
	"text" text NOT NULL,
	"spoken" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "lesson_learner_notes_key_uq" UNIQUE NULLS NOT DISTINCT("profile_id","lesson_id","section_id","kind"),
	CONSTRAINT "lesson_learner_notes_kind_check" CHECK ("members"."lesson_learner_notes"."kind" in ('reflexao', 'previsao', 'aprendi')),
	CONSTRAINT "lesson_learner_notes_section_check" CHECK (("members"."lesson_learner_notes"."kind" = 'previsao') = ("members"."lesson_learner_notes"."section_id" is not null)),
	CONSTRAINT "lesson_learner_notes_text_check" CHECK (char_length("members"."lesson_learner_notes"."text") between 1 and 280)
);
--> statement-breakpoint
ALTER TABLE "members"."lesson_learner_notes" ADD CONSTRAINT "lesson_learner_notes_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_learner_notes_recent_idx" ON "members"."lesson_learner_notes" USING btree ("profile_id","updated_at");