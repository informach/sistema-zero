CREATE TABLE "members"."activities" (
	"id" uuid PRIMARY KEY NOT NULL,
	"library_id" uuid NOT NULL,
	"current_revision_id" uuid,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."activity_draft_authors" (
	"draft_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"first_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_draft_authors_draft_id_actor_id_pk" PRIMARY KEY("draft_id","actor_id")
);
--> statement-breakpoint
CREATE TABLE "members"."activity_drafts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"activity_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"content" jsonb NOT NULL,
	"content_sha256" varchar(64) NOT NULL,
	"state" text NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_drafts_activity_id_unique" UNIQUE("activity_id"),
	CONSTRAINT "activity_drafts_version_check" CHECK ("members"."activity_drafts"."version" >= 1),
	CONSTRAINT "activity_drafts_state_check" CHECK ("members"."activity_drafts"."state" in ('active','archived')),
	CONSTRAINT "activity_drafts_sha_check" CHECK ("members"."activity_drafts"."content_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."activity_editorial_reviews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"preview_id" uuid NOT NULL,
	"content_sha256" varchar(64) NOT NULL,
	"reviewer_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"summary" varchar(4000) NOT NULL,
	"criteria" jsonb NOT NULL,
	"qualification" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_editorial_reviews_reviewer_uq" UNIQUE("preview_id","reviewer_id"),
	CONSTRAINT "activity_editorial_reviews_decision_check" CHECK ("members"."activity_editorial_reviews"."decision" in ('approved','changes_requested')),
	CONSTRAINT "activity_editorial_reviews_approved_check" CHECK ("members"."activity_editorial_reviews"."decision" <> 'approved' or "members"."activity_editorial_reviews"."qualification" = '[]'::jsonb)
);
--> statement-breakpoint
CREATE TABLE "members"."activity_libraries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" varchar(60) NOT NULL,
	"title" varchar(120) NOT NULL,
	"description" varchar(2000) NOT NULL,
	"curriculum_framework" varchar(200),
	"state" text NOT NULL,
	"version" integer NOT NULL,
	"published_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_libraries_slug_unique" UNIQUE("slug"),
	CONSTRAINT "activity_libraries_slug_check" CHECK ("members"."activity_libraries"."slug" ~ '^[a-z0-9]+([-_][a-z0-9]+)*$' and char_length("members"."activity_libraries"."slug") between 2 and 60),
	CONSTRAINT "activity_libraries_title_check" CHECK (char_length(btrim("members"."activity_libraries"."title")) >= 3),
	CONSTRAINT "activity_libraries_state_check" CHECK ("members"."activity_libraries"."state" in ('draft','published','archived')),
	CONSTRAINT "activity_libraries_version_check" CHECK ("members"."activity_libraries"."version" >= 1),
	CONSTRAINT "activity_libraries_published_check" CHECK ("members"."activity_libraries"."state" <> 'published' or "members"."activity_libraries"."published_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "members"."activity_library_operations" (
	"request_id" uuid PRIMARY KEY NOT NULL,
	"kind" varchar(40) NOT NULL,
	"actor_id" uuid NOT NULL,
	"fingerprint" varchar(64) NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_library_operations_fingerprint_check" CHECK ("members"."activity_library_operations"."fingerprint" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."activity_materials" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"mime" varchar(100) NOT NULL,
	"bytes" integer NOT NULL,
	"audience" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"license_ref" varchar(200) NOT NULL,
	"license_note" varchar(2000) NOT NULL,
	"state" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"reserved_until" timestamp with time zone NOT NULL,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "activity_materials_sha256_unique" UNIQUE("sha256"),
	CONSTRAINT "activity_materials_sha_check" CHECK ("members"."activity_materials"."sha256" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "activity_materials_bytes_check" CHECK ("members"."activity_materials"."bytes" between 1 and 52428800),
	CONSTRAINT "activity_materials_audience_check" CHECK ("members"."activity_materials"."audience" in ('learner','guardian','professional','reviewer')),
	CONSTRAINT "activity_materials_license_check" CHECK (char_length(btrim("members"."activity_materials"."license_ref")) > 0 and char_length(btrim("members"."activity_materials"."license_note")) > 0),
	CONSTRAINT "activity_materials_state_check" CHECK (("members"."activity_materials"."state" = 'reserved' and "members"."activity_materials"."confirmed_at" is null) or ("members"."activity_materials"."state" = 'confirmed' and "members"."activity_materials"."confirmed_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "members"."activity_previews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"draft_id" uuid NOT NULL,
	"draft_version" integer NOT NULL,
	"library_version" integer NOT NULL,
	"content" jsonb NOT NULL,
	"content_sha256" varchar(64) NOT NULL,
	"ready" boolean NOT NULL,
	"issues" jsonb NOT NULL,
	"materials" jsonb NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_previews_sha_check" CHECK ("members"."activity_previews"."content_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."activity_revision_withdrawals" (
	"revision_id" uuid PRIMARY KEY NOT NULL,
	"reason" text NOT NULL,
	"impact" varchar(2000) NOT NULL,
	"replacement_revision_id" uuid,
	"blocks_execution" boolean NOT NULL,
	"withdrawn_by" uuid NOT NULL,
	"withdrawn_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_revision_withdrawals_reason_check" CHECK ("members"."activity_revision_withdrawals"."reason" in ('correction','pedagogical_error','safety','retired')),
	CONSTRAINT "activity_revision_withdrawals_blocks_check" CHECK ("members"."activity_revision_withdrawals"."blocks_execution" = ("members"."activity_revision_withdrawals"."reason" = 'safety')),
	CONSTRAINT "activity_revision_withdrawals_impact_check" CHECK (char_length(btrim("members"."activity_revision_withdrawals"."impact")) >= 20),
	CONSTRAINT "activity_revision_withdrawals_replacement_check" CHECK ("members"."activity_revision_withdrawals"."replacement_revision_id" is null or "members"."activity_revision_withdrawals"."replacement_revision_id" <> "members"."activity_revision_withdrawals"."revision_id")
);
--> statement-breakpoint
CREATE TABLE "members"."activity_revisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"activity_id" uuid NOT NULL,
	"library_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"content" jsonb NOT NULL,
	"content_sha256" varchar(64) NOT NULL,
	"materials" jsonb NOT NULL,
	"preview_id" uuid NOT NULL,
	"review_id" uuid NOT NULL,
	"published_by" uuid NOT NULL,
	"approved_by" uuid NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_revisions_review_id_unique" UNIQUE("review_id"),
	CONSTRAINT "activity_revisions_number_uq" UNIQUE("activity_id","number"),
	CONSTRAINT "activity_revisions_number_check" CHECK ("members"."activity_revisions"."number" >= 1),
	CONSTRAINT "activity_revisions_sha_check" CHECK ("members"."activity_revisions"."content_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."activities" ADD CONSTRAINT "activities_library_id_activity_libraries_id_fk" FOREIGN KEY ("library_id") REFERENCES "members"."activity_libraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activities" ADD CONSTRAINT "activities_current_revision_id_activity_revisions_id_fk" FOREIGN KEY ("current_revision_id") REFERENCES "members"."activity_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_draft_authors" ADD CONSTRAINT "activity_draft_authors_draft_id_activity_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "members"."activity_drafts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_drafts" ADD CONSTRAINT "activity_drafts_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "members"."activities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_editorial_reviews" ADD CONSTRAINT "activity_editorial_reviews_preview_id_activity_previews_id_fk" FOREIGN KEY ("preview_id") REFERENCES "members"."activity_previews"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_previews" ADD CONSTRAINT "activity_previews_draft_id_activity_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "members"."activity_drafts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revision_withdrawals" ADD CONSTRAINT "activity_withdrawals_revision_fk" FOREIGN KEY ("revision_id") REFERENCES "members"."activity_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revision_withdrawals" ADD CONSTRAINT "activity_withdrawals_replacement_fk" FOREIGN KEY ("replacement_revision_id") REFERENCES "members"."activity_revisions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revisions" ADD CONSTRAINT "activity_revisions_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "members"."activities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revisions" ADD CONSTRAINT "activity_revisions_library_id_activity_libraries_id_fk" FOREIGN KEY ("library_id") REFERENCES "members"."activity_libraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revisions" ADD CONSTRAINT "activity_revisions_preview_id_activity_previews_id_fk" FOREIGN KEY ("preview_id") REFERENCES "members"."activity_previews"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_revisions" ADD CONSTRAINT "activity_revisions_review_id_activity_editorial_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "members"."activity_editorial_reviews"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_library_idx" ON "members"."activities" USING btree ("library_id");--> statement-breakpoint
CREATE INDEX "activity_previews_draft_idx" ON "members"."activity_previews" USING btree ("draft_id","created_at");