ALTER TABLE "members"."courses" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
UPDATE "members"."courses" SET "published_at" = "created_at" WHERE "status" IN ('published', 'archived') AND "published_at" IS NULL;
