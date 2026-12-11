CREATE TABLE "members"."age_band_tool_policy_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"band" text NOT NULL,
	"capabilities" jsonb NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "age_band_tool_policy_history_band_at_idx" ON "members"."age_band_tool_policy_history" USING btree ("band","updated_at");