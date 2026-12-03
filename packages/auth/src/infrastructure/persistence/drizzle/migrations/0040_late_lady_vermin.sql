CREATE TABLE "auth"."assurance_decision_revocations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"decision_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"revoked_by" uuid NOT NULL,
	"revoked_at" timestamp with time zone NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "assurance_decision_revocations_decision_uq" UNIQUE("decision_id"),
	CONSTRAINT "assurance_decision_revocations_request_uq" UNIQUE("revoked_by","request_id"),
	CONSTRAINT "assurance_decision_revocations_hash_ck" CHECK ("auth"."assurance_decision_revocations"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "assurance_decision_revocations_reason_ck" CHECK ("auth"."assurance_decision_revocations"."reason" in ('incorrect_evidence','subject_request','policy_review'))
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"evidence_id" uuid NOT NULL,
	"assessed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "assurance_decisions_evidence_uq" UNIQUE("evidence_id"),
	CONSTRAINT "assurance_decisions_period_ck" CHECK ("auth"."assurance_decisions"."expires_at" > "auth"."assurance_decisions"."assessed_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_evidence" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid,
	"account_id" uuid,
	"profile_details_version" integer,
	"policy_id" uuid NOT NULL,
	"method_ref" uuid NOT NULL,
	"method_kind" text NOT NULL,
	"outcome" text NOT NULL,
	"age_band" text,
	"recorded_by" uuid NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	"review_note" text NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	CONSTRAINT "assurance_evidence_request_uq" UNIQUE("recorded_by","request_id"),
	CONSTRAINT "assurance_evidence_subject_ck" CHECK (("auth"."assurance_evidence"."profile_id" is not null and "auth"."assurance_evidence"."account_id" is null and "auth"."assurance_evidence"."profile_details_version" is not null and "auth"."assurance_evidence"."profile_details_version" >= 1) or ("auth"."assurance_evidence"."account_id" is not null and "auth"."assurance_evidence"."profile_id" is null and "auth"."assurance_evidence"."profile_details_version" is null)),
	CONSTRAINT "assurance_evidence_outcome_ck" CHECK (("auth"."assurance_evidence"."method_kind" = 'declared_age' and "auth"."assurance_evidence"."outcome" = 'declared') or ("auth"."assurance_evidence"."method_kind" = 'manual_age_review' and "auth"."assurance_evidence"."outcome" in ('verified','inconclusive'))),
	CONSTRAINT "assurance_evidence_band_ck" CHECK (("auth"."assurance_evidence"."age_band" is null or "auth"."assurance_evidence"."age_band" in ('under_13','13_to_15','16_to_17','adult')) and ("auth"."assurance_evidence"."outcome" <> 'verified' or "auth"."assurance_evidence"."age_band" is not null)),
	CONSTRAINT "assurance_evidence_note_ck" CHECK (char_length(btrim("auth"."assurance_evidence"."review_note")) between 20 and 2000 and "auth"."assurance_evidence"."request_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_policies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"subject_kind" text NOT NULL,
	"policy_version" text NOT NULL,
	"rules" jsonb NOT NULL,
	"body_sha256" text NOT NULL,
	"state" text DEFAULT 'draft' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"publication_ref" uuid,
	"published_by" uuid,
	"published_at" timestamp with time zone,
	CONSTRAINT "assurance_policies_revision_uq" UNIQUE("purpose","subject_kind","policy_version"),
	CONSTRAINT "assurance_policies_purpose_ck" CHECK ("auth"."assurance_policies"."purpose" in ('educational_access','profile_administration','guardian_transfer','profile_claim','learning_followup','community_participation','social_publication','voice_messages','conversational_ai','live_microphone','live_camera','live_transmission','live_recording')),
	CONSTRAINT "assurance_policies_subject_ck" CHECK ("auth"."assurance_policies"."subject_kind" in ('account','profile')),
	CONSTRAINT "assurance_policies_state_ck" CHECK ("auth"."assurance_policies"."state" in ('draft','published','withdrawn')),
	CONSTRAINT "assurance_policies_rules_ck" CHECK (jsonb_typeof("auth"."assurance_policies"."rules") = 'object' and "auth"."assurance_policies"."body_sha256" ~ '^[0-9a-f]{64}$' and char_length("auth"."assurance_policies"."policy_version") between 1 and 100),
	CONSTRAINT "assurance_policies_publication_ck" CHECK (("auth"."assurance_policies"."state" = 'draft' and "auth"."assurance_policies"."publication_ref" is null and "auth"."assurance_policies"."published_by" is null and "auth"."assurance_policies"."published_at" is null) or ("auth"."assurance_policies"."state" in ('published','withdrawn') and "auth"."assurance_policies"."publication_ref" is not null and "auth"."assurance_policies"."published_by" is not null and "auth"."assurance_policies"."published_at" is not null and "auth"."assurance_policies"."published_at" >= "auth"."assurance_policies"."created_at"))
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_policy_methods" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy_id" uuid NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "assurance_policy_methods_kind_uq" UNIQUE("policy_id","kind"),
	CONSTRAINT "assurance_policy_methods_identity_uq" UNIQUE("id","policy_id","kind"),
	CONSTRAINT "assurance_policy_methods_kind_ck" CHECK ("auth"."assurance_policy_methods"."kind" in ('declared_age','manual_age_review'))
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_policy_reviews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy_id" uuid NOT NULL,
	"body_sha256" text NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"reviewed_by" uuid NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	"previous_policy_id" uuid,
	CONSTRAINT "assurance_policy_reviews_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "assurance_policy_reviews_request_uq" UNIQUE("reviewed_by","request_id"),
	CONSTRAINT "assurance_policy_reviews_receipt_uq" UNIQUE("id","policy_id","body_sha256","reviewed_by","reviewed_at"),
	CONSTRAINT "assurance_policy_reviews_hash_ck" CHECK ("auth"."assurance_policy_reviews"."body_sha256" ~ '^[0-9a-f]{64}$' and "auth"."assurance_policy_reviews"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "assurance_policy_reviews_previous_ck" CHECK ("auth"."assurance_policy_reviews"."previous_policy_id" is null or "auth"."assurance_policy_reviews"."previous_policy_id" <> "auth"."assurance_policy_reviews"."policy_id")
);
--> statement-breakpoint
CREATE TABLE "auth"."assurance_policy_withdrawals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"withdrawn_by" uuid NOT NULL,
	"withdrawn_at" timestamp with time zone NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "assurance_policy_withdrawals_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "assurance_policy_withdrawals_request_uq" UNIQUE("withdrawn_by","request_id"),
	CONSTRAINT "assurance_policy_withdrawals_hash_ck" CHECK ("auth"."assurance_policy_withdrawals"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "assurance_policy_withdrawals_reason_ck" CHECK ("auth"."assurance_policy_withdrawals"."reason" in ('correction','normative_review','retired'))
);
--> statement-breakpoint
ALTER TABLE "auth"."assurance_decision_revocations" ADD CONSTRAINT "assurance_decision_revocations_decision_id_assurance_decisions_id_fk" FOREIGN KEY ("decision_id") REFERENCES "auth"."assurance_decisions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_decisions" ADD CONSTRAINT "assurance_decisions_evidence_id_assurance_evidence_id_fk" FOREIGN KEY ("evidence_id") REFERENCES "auth"."assurance_evidence"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_evidence" ADD CONSTRAINT "assurance_evidence_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_evidence" ADD CONSTRAINT "assurance_evidence_account_id_users_id_fk" FOREIGN KEY ("account_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_evidence" ADD CONSTRAINT "assurance_evidence_method_fk" FOREIGN KEY ("method_ref","policy_id","method_kind") REFERENCES "auth"."assurance_policy_methods"("id","policy_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_policies" ADD CONSTRAINT "assurance_policies_review_fk" FOREIGN KEY ("publication_ref","id","body_sha256","published_by","published_at") REFERENCES "auth"."assurance_policy_reviews"("id","policy_id","body_sha256","reviewed_by","reviewed_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_policy_methods" ADD CONSTRAINT "assurance_policy_methods_policy_id_assurance_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."assurance_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_policy_reviews" ADD CONSTRAINT "assurance_policy_reviews_policy_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."assurance_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_policy_reviews" ADD CONSTRAINT "assurance_policy_reviews_previous_fk" FOREIGN KEY ("previous_policy_id") REFERENCES "auth"."assurance_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."assurance_policy_withdrawals" ADD CONSTRAINT "assurance_policy_withdrawals_policy_id_assurance_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."assurance_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assurance_evidence_profile_idx" ON "auth"."assurance_evidence" USING btree ("profile_id","recorded_at");--> statement-breakpoint
CREATE INDEX "assurance_evidence_account_idx" ON "auth"."assurance_evidence" USING btree ("account_id","recorded_at");--> statement-breakpoint
CREATE UNIQUE INDEX "assurance_policies_current_uq" ON "auth"."assurance_policies" USING btree ("purpose","subject_kind") WHERE "auth"."assurance_policies"."state" = 'published';