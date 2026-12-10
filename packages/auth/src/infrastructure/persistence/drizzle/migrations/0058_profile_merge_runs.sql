CREATE TABLE "auth"."profile_merge_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"origin" text NOT NULL,
	"source_profile_id" uuid NOT NULL,
	"target_profile_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"ticket_id" uuid,
	"started_by" uuid NOT NULL,
	"started_session_id" uuid NOT NULL,
	"state" text NOT NULL,
	"reason" text,
	"preview" jsonb,
	"preview_hash" text,
	"preview_expires_at" timestamp with time zone,
	"consent_record" jsonb,
	"consent_hash" text,
	"consented_at" timestamp with time zone,
	"steps" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"lease_token" uuid,
	"last_error" text,
	"revert_requested_by" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "profile_merge_runs_state_ck" CHECK ("auth"."profile_merge_runs"."state" in ('previewing','preview','unavailable','expired','consented','running','done','reverting','reverted','failed')),
	CONSTRAINT "profile_merge_runs_origin_ck" CHECK ("auth"."profile_merge_runs"."origin" in ('school_ticket','linked_archived','taken_provisional') and ("auth"."profile_merge_runs"."origin" = 'school_ticket') = ("auth"."profile_merge_runs"."ticket_id" is not null)),
	CONSTRAINT "profile_merge_runs_pair_ck" CHECK ("auth"."profile_merge_runs"."source_profile_id" <> "auth"."profile_merge_runs"."target_profile_id"),
	CONSTRAINT "profile_merge_runs_hashes_ck" CHECK (("auth"."profile_merge_runs"."preview_hash" is null or "auth"."profile_merge_runs"."preview_hash" ~ '^[0-9a-f]{64}$') and ("auth"."profile_merge_runs"."consent_hash" is null or "auth"."profile_merge_runs"."consent_hash" ~ '^[0-9a-f]{64}$') and ("auth"."profile_merge_runs"."consent_hash" is null) = ("auth"."profile_merge_runs"."consented_at" is null) and ("auth"."profile_merge_runs"."consent_hash" is null) = ("auth"."profile_merge_runs"."consent_record" is null) and ("auth"."profile_merge_runs"."consent_hash" is null or "auth"."profile_merge_runs"."preview_hash" is not null) and "auth"."profile_merge_runs"."attempts" >= 0),
	CONSTRAINT "profile_merge_runs_consent_ck" CHECK ("auth"."profile_merge_runs"."state" in ('previewing','preview','unavailable','expired') or "auth"."profile_merge_runs"."consent_hash" is not null),
	CONSTRAINT "profile_merge_runs_finished_ck" CHECK (("auth"."profile_merge_runs"."state" in ('unavailable','expired','done','reverted','failed')) = ("auth"."profile_merge_runs"."finished_at" is not null) and "auth"."profile_merge_runs"."updated_at" >= "auth"."profile_merge_runs"."created_at")
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_runs" ADD CONSTRAINT "profile_merge_runs_source_profile_id_profiles_id_fk" FOREIGN KEY ("source_profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_runs" ADD CONSTRAINT "profile_merge_runs_target_profile_id_profiles_id_fk" FOREIGN KEY ("target_profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_runs" ADD CONSTRAINT "profile_merge_runs_ticket_id_institution_access_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "auth"."institution_access_tickets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_runs_source_live_uq" ON "auth"."profile_merge_runs" USING btree ("source_profile_id") WHERE "auth"."profile_merge_runs"."state" in ('previewing','preview','consented','running','reverting','failed');--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_runs_target_live_uq" ON "auth"."profile_merge_runs" USING btree ("target_profile_id") WHERE "auth"."profile_merge_runs"."state" in ('previewing','preview','consented','running','reverting','failed');--> statement-breakpoint
CREATE INDEX "profile_merge_runs_due_idx" ON "auth"."profile_merge_runs" USING btree ("next_attempt_at","id") WHERE "auth"."profile_merge_runs"."state" in ('consented','running','reverting');--> statement-breakpoint
CREATE INDEX "profile_merge_runs_learner_idx" ON "auth"."profile_merge_runs" USING btree ("institution_id","registration_id");