CREATE TABLE "members"."activity_assessment_plans" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"strategy" text NOT NULL,
	"goal_minutes" smallint NOT NULL,
	"share_process" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_assessment_plans_strategy_check" CHECK ("members"."activity_assessment_plans"."strategy" in ('order', 'two_passes')),
	CONSTRAINT "activity_assessment_plans_goal_check" CHECK ("members"."activity_assessment_plans"."goal_minutes" in (30, 38, 45))
);
--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_plans" ADD CONSTRAINT "activity_assessment_plans_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_assessment_plans_profile_idx" ON "members"."activity_assessment_plans" USING btree ("profile_id");