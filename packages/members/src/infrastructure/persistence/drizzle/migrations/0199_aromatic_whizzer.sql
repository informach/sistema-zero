DROP INDEX "members"."access_work_continuity_uq";--> statement-breakpoint
ALTER TABLE "members"."access_grants" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "members"."access_work_continuity" ADD COLUMN "allocation_id" uuid;--> statement-breakpoint
CREATE INDEX "access_work_continuity_work_idx" ON "members"."access_work_continuity" USING btree ("work_start_id","grant_id");