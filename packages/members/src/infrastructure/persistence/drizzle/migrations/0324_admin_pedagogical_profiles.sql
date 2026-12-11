CREATE TABLE "members"."age_band_tool_policy_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"band" text NOT NULL,
	"capabilities" jsonb NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."pedagogical_creation_events" (
	"event_key" varchar(64) PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_generation" timestamp(6) with time zone NOT NULL,
	"creator_account_snapshot_id" uuid,
	"tool" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"revision" integer NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text NOT NULL,
	"session_key" varchar(64),
	"effective_band" text,
	"chronological_band" text,
	"band_snapshot_at" timestamp with time zone,
	"guide_edition" text,
	"presentation_version" integer,
	"document_version" integer NOT NULL,
	"policy_revision" text,
	"document_sha256" varchar(64),
	"extension_versions" jsonb,
	"semantic_sha256" varchar(64),
	"has_content" boolean,
	"content_changed" boolean,
	"first_project_save" boolean,
	"server_revision" text,
	"criteria_version" integer NOT NULL,
	CONSTRAINT "pedagogical_creation_events_revision_check" CHECK ("members"."pedagogical_creation_events"."revision" >= 1 and "members"."pedagogical_creation_events"."document_version" >= 1 and "members"."pedagogical_creation_events"."criteria_version" >= 1),
	CONSTRAINT "pedagogical_creation_events_subject_check" CHECK ("members"."pedagogical_creation_events"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "pedagogical_creation_events_bands_check" CHECK (("members"."pedagogical_creation_events"."effective_band" is null or "members"."pedagogical_creation_events"."effective_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador')) and ("members"."pedagogical_creation_events"."chronological_band" is null or "members"."pedagogical_creation_events"."chronological_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'))),
	CONSTRAINT "pedagogical_creation_events_tool_check" CHECK ("members"."pedagogical_creation_events"."tool" in ('pensa','molda','studio','pinta'))
);
--> statement-breakpoint
CREATE TABLE "members"."pedagogical_observations" (
	"id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"conversation_id" uuid NOT NULL,
	"record" jsonb NOT NULL,
	CONSTRAINT "pedagogical_observations_id_revision_pk" PRIMARY KEY("id","revision"),
	CONSTRAINT "pedagogical_observations_revision_check" CHECK ("members"."pedagogical_observations"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."creations" ADD COLUMN "pending_pedagogical_content" jsonb;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD COLUMN "pending_pedagogical_content" jsonb;--> statement-breakpoint
ALTER TABLE "members"."pedagogical_observations" ADD CONSTRAINT "pedagogical_observations_conversation_id_learning_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "members"."learning_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "age_band_tool_policy_history_band_at_idx" ON "members"."age_band_tool_policy_history" USING btree ("band","updated_at");--> statement-breakpoint
CREATE INDEX "pedagogical_creation_events_subject_idx" ON "members"."pedagogical_creation_events" USING btree ("subject_kind","subject_id","subject_generation","tool","item_id");--> statement-breakpoint
CREATE INDEX "pedagogical_creation_events_period_idx" ON "members"."pedagogical_creation_events" USING btree ("occurred_at","tool","effective_band");--> statement-breakpoint
CREATE INDEX "pedagogical_observations_conversation_idx" ON "members"."pedagogical_observations" USING btree ("conversation_id");