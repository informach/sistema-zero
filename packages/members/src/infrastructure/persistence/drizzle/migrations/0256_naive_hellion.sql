ALTER TABLE "members"."access_work_starts" DROP CONSTRAINT "access_work_starts_work_check";--> statement-breakpoint
ALTER TABLE "members"."access_work_starts" ADD COLUMN "owner" jsonb;--> statement-breakpoint
ALTER TABLE "members"."access_work_starts" ADD CONSTRAINT "access_work_starts_owner_check" CHECK ((
      ("members"."access_work_starts"."owner" is null and "members"."access_work_starts"."work"->>'kind' <> 'activity_demo') or
      (jsonb_typeof("members"."access_work_starts"."owner") = 'object' and "members"."access_work_starts"."owner"->>'kind' = 'adult_account'
       and "members"."access_work_starts"."owner"->>'accountId' ~ '^[0-9a-fA-F-]{36}$'
       and "members"."access_work_starts"."work"->>'kind' = 'activity_demo' and "members"."access_work_starts"."work"->>'accountId' = "members"."access_work_starts"."owner"->>'accountId')
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."access_work_starts" ADD CONSTRAINT "access_work_starts_work_check" CHECK ((jsonb_typeof("members"."access_work_starts"."work") = 'object' and "members"."access_work_starts"."work"->>'kind' in ('created_work', 'activity_attempt', 'activity_demo', 'journey_execution', 'assignment_variation_response')) is true);