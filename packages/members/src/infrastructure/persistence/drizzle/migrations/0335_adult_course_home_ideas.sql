CREATE TABLE "members"."adult_course_home_ideas" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"lesson_id" uuid,
	"text" varchar(280) NOT NULL,
	"spoken" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"done_at" timestamp with time zone,
	CONSTRAINT "adult_course_home_ideas_account_id_course_id_pk" PRIMARY KEY("account_id","course_id"),
	CONSTRAINT "adult_course_home_ideas_text_ck" CHECK (char_length(btrim("members"."adult_course_home_ideas"."text")) between 1 and 280)
);
--> statement-breakpoint
ALTER TABLE "members"."adult_course_home_ideas" ADD CONSTRAINT "adult_course_home_ideas_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;