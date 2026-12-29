CREATE TABLE "members"."lesson_set_items" (
	"set_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "lesson_set_items_set_id_lesson_id_pk" PRIMARY KEY("set_id","lesson_id"),
	CONSTRAINT "lesson_set_items_set_position_uq" UNIQUE("set_id","position"),
	CONSTRAINT "lesson_set_items_position_check" CHECK ("members"."lesson_set_items"."position" between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "members"."lesson_sets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"course_id" uuid NOT NULL,
	"title" varchar(120) NOT NULL,
	"description" varchar(300),
	"meetings" smallint,
	"status" text DEFAULT 'rascunho' NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_sets_status_check" CHECK ("members"."lesson_sets"."status" in ('rascunho', 'publicado', 'arquivado')),
	CONSTRAINT "lesson_sets_title_check" CHECK (char_length(btrim("members"."lesson_sets"."title")) >= 3),
	CONSTRAINT "lesson_sets_meetings_check" CHECK ("members"."lesson_sets"."meetings" is null or "members"."lesson_sets"."meetings" between 1 and 20)
);
--> statement-breakpoint
ALTER TABLE "members"."lesson_set_items" ADD CONSTRAINT "lesson_set_items_set_id_lesson_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "members"."lesson_sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_set_items" ADD CONSTRAINT "lesson_set_items_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_sets" ADD CONSTRAINT "lesson_sets_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_set_items_lesson_idx" ON "members"."lesson_set_items" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "lesson_sets_course_idx" ON "members"."lesson_sets" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "lesson_sets_status_idx" ON "members"."lesson_sets" USING btree ("status");