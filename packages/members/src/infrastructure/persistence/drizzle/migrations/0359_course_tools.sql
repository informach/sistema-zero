CREATE TABLE "members"."adult_course_tools" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"state" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_course_tools_account_id_course_id_pk" PRIMARY KEY("account_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "course_tools" jsonb;--> statement-breakpoint
ALTER TABLE "members"."adult_course_tools" ADD CONSTRAINT "adult_course_tools_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;