CREATE TABLE "auth"."consent_policies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"context_kind" text NOT NULL,
	"policy_version" text NOT NULL,
	"text_version" text NOT NULL,
	"text_sha256" text NOT NULL,
	"text_body" text NOT NULL,
	"state" text DEFAULT 'draft' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"publication_ref" uuid,
	"published_by" uuid,
	"published_at" timestamp with time zone,
	CONSTRAINT "consent_policies_revision_uq" UNIQUE("purpose","context_kind","policy_version"),
	CONSTRAINT "consent_policies_snapshot_uq" UNIQUE("id","purpose","policy_version","text_version","text_sha256"),
	CONSTRAINT "consent_policies_purpose_ck" CHECK ("auth"."consent_policies"."purpose" in ('learning_followup','community_participation','social_publication','voice_messages','conversational_ai','live_microphone','live_camera','live_transmission','live_recording')),
	CONSTRAINT "consent_policies_context_ck" CHECK ("auth"."consent_policies"."context_kind" in ('platform','workshop_session','institution')),
	CONSTRAINT "consent_policies_state_ck" CHECK ("auth"."consent_policies"."state" in ('draft','published','withdrawn')),
	CONSTRAINT "consent_policies_text_ck" CHECK (char_length("auth"."consent_policies"."text_body") between 1 and 20000 and "auth"."consent_policies"."text_sha256" ~ '^[0-9a-f]{64}$' and char_length("auth"."consent_policies"."policy_version") between 1 and 100 and char_length("auth"."consent_policies"."text_version") between 1 and 100),
	CONSTRAINT "consent_policies_publication_ck" CHECK (("auth"."consent_policies"."state" = 'draft' and "auth"."consent_policies"."publication_ref" is null and "auth"."consent_policies"."published_by" is null and "auth"."consent_policies"."published_at" is null) or ("auth"."consent_policies"."state" in ('published','withdrawn') and "auth"."consent_policies"."publication_ref" is not null and "auth"."consent_policies"."published_by" is not null and "auth"."consent_policies"."published_at" is not null and "auth"."consent_policies"."published_at" >= "auth"."consent_policies"."created_at"))
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD COLUMN "policy_id" uuid NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "consent_policies_current_uq" ON "auth"."consent_policies" USING btree ("purpose","context_kind") WHERE "auth"."consent_policies"."state" = 'published';--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_policy_snapshot_fk" FOREIGN KEY ("policy_id","purpose","policy_version","text_version","text_sha256") REFERENCES "auth"."consent_policies"("id","purpose","policy_version","text_version","text_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_no_negative_expiry_ck" CHECK ("auth"."profile_consent_decisions"."decision" = 'allow' or "auth"."profile_consent_decisions"."expires_at" is null);