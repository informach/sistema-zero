CREATE TABLE "members"."learning_saved_courses" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"saved_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_saved_courses_subject_kind_subject_id_course_id_pk" PRIMARY KEY("subject_kind","subject_id","course_id"),
	CONSTRAINT "learning_saved_courses_subject_ck" CHECK ("members"."learning_saved_courses"."subject_kind" in ('adult_account','learner_profile') and ("members"."learning_saved_courses"."subject_kind"<>'adult_account' or "members"."learning_saved_courses"."subject_id"="members"."learning_saved_courses"."creator_account_snapshot_id"))
);
--> statement-breakpoint
ALTER TABLE "members"."learning_saved_courses" ADD CONSTRAINT "learning_saved_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learning_saved_courses_subject_saved_idx" ON "members"."learning_saved_courses" USING btree ("subject_kind","subject_id","saved_at" DESC NULLS LAST,"course_id");