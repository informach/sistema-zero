CREATE TABLE "members"."family_dependency_dirty_profiles" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"profile_age_version" integer NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	CONSTRAINT "family_dependency_dirty_profiles_version_ck" CHECK ("members"."family_dependency_dirty_profiles"."profile_age_version" > 0),
	CONSTRAINT "family_dependency_dirty_profiles_time_ck" CHECK (isfinite("members"."family_dependency_dirty_profiles"."received_at"))
);
--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD COLUMN "family_dependent_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD COLUMN "family_dependency_age_version" integer;--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD COLUMN "family_dependency_processed_hint_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD COLUMN "family_dependency_probed_at" timestamp with time zone DEFAULT '1970-01-01T00:00:00Z'::timestamptz NOT NULL;--> statement-breakpoint
CREATE INDEX "family_dependency_dirty_profiles_received_idx" ON "members"."family_dependency_dirty_profiles" USING btree ("received_at","profile_id");--> statement-breakpoint
CREATE INDEX "access_work_starts_work_profile_idx" ON "members"."access_work_starts" USING btree ("work","profile_id");--> statement-breakpoint
CREATE INDEX "profile_allocations_family_dependency_due_idx" ON "members"."profile_allocations" USING btree ("family_dependent_until","id") WHERE "members"."profile_allocations"."state" = 'active' and "members"."profile_allocations"."family_dependent_until" is not null;--> statement-breakpoint
CREATE INDEX "profile_allocations_dependency_probe_idx" ON "members"."profile_allocations" USING btree ("family_dependency_probed_at","id") WHERE "members"."profile_allocations"."state" = 'active' and "members"."profile_allocations"."source_kind" = 'purchase' and "members"."profile_allocations"."beneficiary_kind" = 'family';--> statement-breakpoint
CREATE INDEX "profile_allocations_source_dependency_probe_idx" ON "members"."profile_allocations" USING btree ("source_kind","source_id","family_dependency_probed_at","id") WHERE "members"."profile_allocations"."state" = 'active' and "members"."profile_allocations"."source_kind" = 'purchase' and "members"."profile_allocations"."beneficiary_kind" = 'family';--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD CONSTRAINT "profile_allocations_dependency_hint_version_ck" CHECK ("members"."profile_allocations"."family_dependency_processed_hint_version" >= 0);--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD CONSTRAINT "profile_allocations_family_dependency_ck" CHECK (("members"."profile_allocations"."family_dependent_until" is null and "members"."profile_allocations"."family_dependency_age_version" is null)
        or ("members"."profile_allocations"."family_dependent_until" is not null and "members"."profile_allocations"."family_dependency_age_version" is not null
          and "members"."profile_allocations"."family_dependency_age_version" > 0 and isfinite("members"."profile_allocations"."family_dependent_until")
          and "members"."profile_allocations"."source_kind" = 'purchase' and "members"."profile_allocations"."beneficiary_kind" = 'family'));