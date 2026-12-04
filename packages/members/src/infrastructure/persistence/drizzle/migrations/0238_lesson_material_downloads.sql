CREATE TABLE "members"."lesson_material_downloads" (
	"lesson_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"attachment_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"first_at" timestamp with time zone NOT NULL,
	"last_at" timestamp with time zone NOT NULL,
	"downloads" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "lesson_material_downloads_lesson_id_attachment_id_user_id_pk" PRIMARY KEY("lesson_id","attachment_id","user_id"),
	CONSTRAINT "lesson_material_downloads_count_check" CHECK ("members"."lesson_material_downloads"."downloads" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."lesson_material_downloads" ADD CONSTRAINT "lesson_material_downloads_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_material_downloads_course_idx" ON "members"."lesson_material_downloads" USING btree ("course_id","lesson_id");