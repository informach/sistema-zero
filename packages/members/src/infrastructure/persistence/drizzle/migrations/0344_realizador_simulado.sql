CREATE TABLE "members"."activity_assessment_share_links" (
	"id" uuid PRIMARY KEY NOT NULL,
	"attempt_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"level" text NOT NULL,
	"first_name" varchar(40),
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "activity_assessment_share_links_level_check" CHECK ("members"."activity_assessment_share_links"."level" in ('scores', 'process')),
	CONSTRAINT "activity_assessment_share_links_hash_check" CHECK ("members"."activity_assessment_share_links"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "activity_assessment_share_links_expiry_check" CHECK ("members"."activity_assessment_share_links"."expires_at" > "members"."activity_assessment_share_links"."created_at")
);
--> statement-breakpoint
CREATE TABLE "members"."realizador_placements" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"objective" text,
	"suggested" text,
	"chosen" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "realizador_placements_objective_check" CHECK ("members"."realizador_placements"."objective" is null or "members"."realizador_placements"."objective" in ('base', 'dia', 'prova', 'interesse')),
	CONSTRAINT "realizador_placements_suggested_check" CHECK ("members"."realizador_placements"."suggested" is null or "members"."realizador_placements"."suggested" in ('base', 'intermediaria', 'olimpica')),
	CONSTRAINT "realizador_placements_chosen_check" CHECK ("members"."realizador_placements"."chosen" in ('base', 'intermediaria', 'olimpica'))
);
--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_plans" DROP CONSTRAINT "activity_assessment_plans_goal_check";--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_plans" ADD COLUMN "calculator" text;--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_share_links" ADD CONSTRAINT "activity_assessment_share_links_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "activity_assessment_share_links_token_key" ON "members"."activity_assessment_share_links" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "activity_assessment_share_links_attempt_idx" ON "members"."activity_assessment_share_links" USING btree ("attempt_id");--> statement-breakpoint
CREATE INDEX "activity_assessment_share_links_profile_idx" ON "members"."activity_assessment_share_links" USING btree ("profile_id");--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_plans" ADD CONSTRAINT "activity_assessment_plans_calculator_check" CHECK ("members"."activity_assessment_plans"."calculator" is null or "members"."activity_assessment_plans"."calculator" in ('on', 'off'));--> statement-breakpoint
ALTER TABLE "members"."activity_assessment_plans" ADD CONSTRAINT "activity_assessment_plans_goal_check" CHECK ("members"."activity_assessment_plans"."goal_minutes" in (0, 30, 38, 45));