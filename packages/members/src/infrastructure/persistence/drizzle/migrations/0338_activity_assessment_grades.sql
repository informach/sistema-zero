CREATE TABLE "members"."activity_assessment_grades" (
	"attempt_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"points" smallint NOT NULL,
	"graded_by" uuid NOT NULL,
	"graded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_assessment_grades_pk" PRIMARY KEY("attempt_id","step_id"),
	CONSTRAINT "activity_assessment_grades_points_check" CHECK ("members"."activity_assessment_grades"."points" in (0, 2, 6, 10))
);
--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_grades" ADD CONSTRAINT "activity_assessment_grades_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_assessment_grades_profile_idx" ON "members"."activity_assessment_grades" USING btree ("profile_id");