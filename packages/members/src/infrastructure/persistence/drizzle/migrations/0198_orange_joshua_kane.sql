CREATE TABLE "members"."access_manual_sources" (
	"source_kind" text DEFAULT 'manual' NOT NULL,
	"source_id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"revoked_by" uuid,
	"revoke_reason" text,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "access_manual_sources_kind_check" CHECK ("members"."access_manual_sources"."source_kind" = 'manual'),
	CONSTRAINT "access_manual_sources_reason_check" CHECK (char_length("members"."access_manual_sources"."reason") between 3 and 500),
	CONSTRAINT "access_manual_sources_revocation_check" CHECK (("members"."access_manual_sources"."revoked_at" is null and "members"."access_manual_sources"."revoked_by" is null and "members"."access_manual_sources"."revoke_reason" is null) or ("members"."access_manual_sources"."revoked_at" is not null and "members"."access_manual_sources"."revoked_by" is not null and char_length("members"."access_manual_sources"."revoke_reason") between 3 and 500))
);
--> statement-breakpoint
CREATE TABLE "members"."access_shadow_observations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"surface" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"resource" jsonb NOT NULL,
	"action" text NOT NULL,
	"legacy_allowed" boolean NOT NULL,
	"license_state" text NOT NULL,
	"outcome" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "access_shadow_outcome_check" CHECK ("members"."access_shadow_observations"."outcome" in ('agree_allowed', 'agree_denied', 'legacy_only', 'license_only', 'license_unavailable'))
);
--> statement-breakpoint
CREATE TABLE "members"."access_source_endings" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" integer NOT NULL,
	"cause" text NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	CONSTRAINT "access_source_endings_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "access_source_endings_cause_check" CHECK ("members"."access_source_endings"."cause" in ('commercial_end', 'security_revoked')),
	CONSTRAINT "access_source_endings_version_check" CHECK ("members"."access_source_endings"."source_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "members"."access_work_continuity" (
	"receipt_id" uuid PRIMARY KEY NOT NULL,
	"work_start_id" uuid NOT NULL,
	"grant_id" uuid NOT NULL,
	"cause" text NOT NULL,
	"covered_from" timestamp with time zone NOT NULL,
	"covered_until" timestamp with time zone NOT NULL,
	"issued_grant_ids" jsonb NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	CONSTRAINT "access_work_continuity_cause_check" CHECK ("members"."access_work_continuity"."cause" in ('period_ended', 'commercial_end', 'security_revoked')),
	CONSTRAINT "access_work_continuity_interval_check" CHECK ("members"."access_work_continuity"."covered_until" >= "members"."access_work_continuity"."covered_from")
);
--> statement-breakpoint
CREATE TABLE "members"."access_work_starts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"work" jsonb NOT NULL,
	"licensed_resource" jsonb NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"first_grant_id" uuid NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"allowed_actions" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "access_work_starts_work_check" CHECK ("members"."access_work_starts"."work"->>'kind' in ('created_work', 'activity_attempt', 'journey_execution', 'assignment_variation_response')),
	CONSTRAINT "access_work_starts_source_check" CHECK ("members"."access_work_starts"."source_kind" <> 'work_continuity'),
	CONSTRAINT "access_work_starts_actions_check" CHECK (jsonb_typeof("members"."access_work_starts"."allowed_actions") = 'array' and jsonb_array_length("members"."access_work_starts"."allowed_actions") between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "members"."access_manual_sources" ADD CONSTRAINT "access_manual_sources_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."access_grant_sources"("kind","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."access_source_endings" ADD CONSTRAINT "access_source_endings_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."access_grant_sources"("kind","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."access_work_continuity" ADD CONSTRAINT "access_work_continuity_work_start_id_access_work_starts_id_fk" FOREIGN KEY ("work_start_id") REFERENCES "members"."access_work_starts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."access_work_starts" ADD CONSTRAINT "access_work_starts_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."access_grant_sources"("kind","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "access_manual_sources_profile_idx" ON "members"."access_manual_sources" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "access_shadow_observed_idx" ON "members"."access_shadow_observations" USING btree ("observed_at");--> statement-breakpoint
CREATE INDEX "access_shadow_outcome_idx" ON "members"."access_shadow_observations" USING btree ("outcome","observed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "access_work_continuity_uq" ON "members"."access_work_continuity" USING btree ("work_start_id","grant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "access_work_starts_uq" ON "members"."access_work_starts" USING btree ("profile_id","work","source_kind","source_id");--> statement-breakpoint
CREATE INDEX "access_work_starts_source_idx" ON "members"."access_work_starts" USING btree ("source_kind","source_id");--> statement-breakpoint
CREATE INDEX "access_decision_audit_decided_idx" ON "members"."access_decision_audit" USING btree ("decided_at");