CREATE TABLE "members"."creator_journey_adult_syncs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"curriculum_version" integer NOT NULL,
	"outcome" text NOT NULL,
	"adult_policy_version" integer,
	"missing_course_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "creator_journey_adult_syncs_outcome_check" CHECK ("members"."creator_journey_adult_syncs"."outcome" in ('synced', 'unchanged', 'pending_equivalence', 'pending_adult_policy')),
	CONSTRAINT "creator_journey_adult_syncs_version_check" CHECK (("members"."creator_journey_adult_syncs"."outcome" in ('synced', 'unchanged')) = ("members"."creator_journey_adult_syncs"."adult_policy_version" is not null))
);
--> statement-breakpoint
CREATE TABLE "members"."creator_journey_curriculum_revisions" (
	"version" integer PRIMARY KEY NOT NULL,
	"previous_version" integer,
	"curriculum" jsonb NOT NULL,
	"curriculum_hash" text NOT NULL,
	"kids_policy_version" integer NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "creator_journey_curriculum_revisions_version_check" CHECK (("members"."creator_journey_curriculum_revisions"."version" = 1 and "members"."creator_journey_curriculum_revisions"."previous_version" is null) or ("members"."creator_journey_curriculum_revisions"."version" > 1 and "members"."creator_journey_curriculum_revisions"."previous_version" = "members"."creator_journey_curriculum_revisions"."version" - 1)),
	CONSTRAINT "creator_journey_curriculum_revisions_hash_check" CHECK ("members"."creator_journey_curriculum_revisions"."curriculum_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "creator_journey_curriculum_revisions_source_check" CHECK ("members"."creator_journey_curriculum_revisions"."source" in ('backfill', 'kids_publication'))
);
--> statement-breakpoint
ALTER TABLE "members"."creator_journey_adult_syncs" ADD CONSTRAINT "creator_journey_adult_syncs_curriculum_version_creator_journey_curriculum_revisions_version_fk" FOREIGN KEY ("curriculum_version") REFERENCES "members"."creator_journey_curriculum_revisions"("version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "creator_journey_adult_syncs_curriculum_idx" ON "members"."creator_journey_adult_syncs" USING btree ("curriculum_version","created_at");