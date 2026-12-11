CREATE TABLE "auth"."family_dependency_changes" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"profile_age_version" integer NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	"claim_id" uuid,
	"lease_until" timestamp with time zone,
	CONSTRAINT "family_dependency_changes_age_version_ck" CHECK ("auth"."family_dependency_changes"."profile_age_version" > 0),
	CONSTRAINT "family_dependency_changes_changed_at_ck" CHECK (isfinite("auth"."family_dependency_changes"."changed_at")),
	CONSTRAINT "family_dependency_changes_lease_ck" CHECK (("auth"."family_dependency_changes"."claim_id" is null and "auth"."family_dependency_changes"."lease_until" is null) or ("auth"."family_dependency_changes"."claim_id" is not null and "auth"."family_dependency_changes"."lease_until" is not null and isfinite("auth"."family_dependency_changes"."lease_until")))
);
--> statement-breakpoint
CREATE INDEX "family_dependency_changes_pending_idx" ON "auth"."family_dependency_changes" USING btree ("lease_until","changed_at","profile_id");