CREATE TABLE "members"."learning_course_ratings" (
	"id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"rating_half" smallint NOT NULL,
	"comment" text,
	"feedback_answers" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_course_ratings_subject_kind_subject_id_course_id_pk" PRIMARY KEY("subject_kind","subject_id","course_id"),
	CONSTRAINT "learning_course_ratings_subject_ck" CHECK ("members"."learning_course_ratings"."subject_kind" in ('adult_account','learner_profile') and ("members"."learning_course_ratings"."subject_kind"<>'adult_account' or "members"."learning_course_ratings"."subject_id"="members"."learning_course_ratings"."creator_account_snapshot_id")),
	CONSTRAINT "learning_course_ratings_value_ck" CHECK ("members"."learning_course_ratings"."rating_half" between 2 and 10),
	CONSTRAINT "learning_course_ratings_time_ck" CHECK ("members"."learning_course_ratings"."updated_at">="members"."learning_course_ratings"."created_at"),
	CONSTRAINT "learning_course_ratings_comment_ck" CHECK ("members"."learning_course_ratings"."comment" is null or length("members"."learning_course_ratings"."comment")<=5000)
);
--> statement-breakpoint
ALTER TABLE "members"."learning_course_ratings" ADD CONSTRAINT "learning_course_ratings_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_course_ratings_id_uq" ON "members"."learning_course_ratings" USING btree ("id");