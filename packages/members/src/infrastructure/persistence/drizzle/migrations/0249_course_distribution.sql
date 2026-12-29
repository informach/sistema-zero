ALTER TABLE "members"."courses" ADD COLUMN "origin" text DEFAULT 'app_specific' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "destination" text;