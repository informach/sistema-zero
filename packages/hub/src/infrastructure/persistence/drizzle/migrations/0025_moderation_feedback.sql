CREATE TABLE IF NOT EXISTS "hub"."appeals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"target_type" "hub"."report_target" NOT NULL,
	"target_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"space_audience" "hub"."audience" NOT NULL,
	"author_id" uuid NOT NULL,
	"author_account_id" text,
	"author_display_name" text,
	"message" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"resolution_note" text,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "appeals_status_check" CHECK ("hub"."appeals"."status" in ('open', 'accepted', 'denied'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hub"."moderation_seen" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"seen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hub"."comments" ADD COLUMN IF NOT EXISTS "moderated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hub"."comments" ADD COLUMN IF NOT EXISTS "moderation_reason" text;--> statement-breakpoint
ALTER TABLE "hub"."reports" ADD COLUMN IF NOT EXISTS "outcome" text;--> statement-breakpoint
ALTER TABLE "hub"."threads" ADD COLUMN IF NOT EXISTS "moderated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hub"."threads" ADD COLUMN IF NOT EXISTS "moderation_reason" text;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "appeals_target_uq" ON "hub"."appeals" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "appeals_status_created_idx" ON "hub"."appeals" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "appeals_author_created_idx" ON "hub"."appeals" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "comments_author_moderated_idx" ON "hub"."comments" USING btree ("author_id","moderated_at") WHERE "hub"."comments"."moderated_at" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "reports_reporter_created_idx" ON "hub"."reports" USING btree ("reporter_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "threads_author_moderated_idx" ON "hub"."threads" USING btree ("author_id","moderated_at") WHERE "hub"."threads"."moderated_at" is not null;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."reports" ADD CONSTRAINT "reports_outcome_check" CHECK ("hub"."reports"."outcome" is null or "hub"."reports"."outcome" in ('removed', 'handled', 'kept'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;