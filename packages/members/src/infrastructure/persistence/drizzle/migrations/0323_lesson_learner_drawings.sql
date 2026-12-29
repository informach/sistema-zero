CREATE TABLE "members"."lesson_learner_drawings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"object_key" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"bytes" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "lesson_learner_drawings_key_uq" UNIQUE("profile_id","lesson_id","kind"),
	CONSTRAINT "lesson_learner_drawings_kind_check" CHECK ("members"."lesson_learner_drawings"."kind" in ('reflexao')),
	CONSTRAINT "lesson_learner_drawings_object_check" CHECK ("members"."lesson_learner_drawings"."object_key" like ('creations/' || "members"."lesson_learner_drawings"."profile_id"::text || '/aula-desenhos/' || "members"."lesson_learner_drawings"."lesson_id"::text || '/%.png') and char_length("members"."lesson_learner_drawings"."object_key") <= 300),
	CONSTRAINT "lesson_learner_drawings_size_check" CHECK ("members"."lesson_learner_drawings"."width" between 1 and 640 and "members"."lesson_learner_drawings"."height" between 1 and 400 and "members"."lesson_learner_drawings"."bytes" between 1 and 262144)
);
--> statement-breakpoint
ALTER TABLE "members"."lesson_learner_drawings" ADD CONSTRAINT "lesson_learner_drawings_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_learner_drawings_recent_idx" ON "members"."lesson_learner_drawings" USING btree ("profile_id","updated_at");