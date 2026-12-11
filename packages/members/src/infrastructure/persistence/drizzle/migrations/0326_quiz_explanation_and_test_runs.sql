CREATE TABLE "members"."studio_student_test_runs" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"project_id" varchar(80) NOT NULL,
	"project_name" varchar(120) NOT NULL,
	"total" integer NOT NULL,
	"passed" integer NOT NULL,
	"first_failed" varchar(60),
	"ran_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_student_test_runs_subject_kind_subject_id_project_id_pk" PRIMARY KEY("subject_kind","subject_id","project_id"),
	CONSTRAINT "studio_student_test_runs_ck" CHECK ("members"."studio_student_test_runs"."subject_kind" in ('adult_account','learner_profile') and "members"."studio_student_test_runs"."total" between 1 and 20 and "members"."studio_student_test_runs"."passed" between 0 and "members"."studio_student_test_runs"."total")
);
--> statement-breakpoint
ALTER TABLE "members"."quiz_attempts" ADD COLUMN "explanation" text;--> statement-breakpoint
CREATE INDEX "studio_student_test_runs_recent_idx" ON "members"."studio_student_test_runs" USING btree ("subject_kind","subject_id","ran_at");