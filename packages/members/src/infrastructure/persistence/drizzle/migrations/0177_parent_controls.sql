CREATE TABLE "members"."parent_controls" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"ai_chat" boolean DEFAULT true NOT NULL,
	"streak" boolean DEFAULT true NOT NULL,
	"clube" boolean DEFAULT true NOT NULL,
	"ranking" boolean DEFAULT true NOT NULL,
	"daily_limit_minutes" integer,
	"limit_warning" boolean DEFAULT true NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "parent_controls_daily_limit_check" CHECK ("members"."parent_controls"."daily_limit_minutes" is null or ("members"."parent_controls"."daily_limit_minutes" between 15 and 720 and "members"."parent_controls"."daily_limit_minutes" % 15 = 0))
);
--> statement-breakpoint
CREATE INDEX "parent_controls_account_idx" ON "members"."parent_controls" USING btree ("account_id");