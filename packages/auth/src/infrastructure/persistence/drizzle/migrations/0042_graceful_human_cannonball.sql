CREATE TABLE "auth"."guardianship_policies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy_version" text NOT NULL,
	"canonical_body" text NOT NULL,
	"body_sha256" text NOT NULL,
	"state" text DEFAULT 'draft' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"publication_ref" uuid,
	"withdrawal_ref" uuid,
	CONSTRAINT "guardianship_policies_version_uq" UNIQUE("policy_version"),
	CONSTRAINT "guardianship_policies_hash_uq" UNIQUE("id","body_sha256"),
	CONSTRAINT "guardianship_policies_state_ck" CHECK ("auth"."guardianship_policies"."state" in ('draft','published','superseded','withdrawn')),
	CONSTRAINT "guardianship_policies_publication_ck" CHECK (("auth"."guardianship_policies"."state" = 'draft') = ("auth"."guardianship_policies"."publication_ref" is null)),
	CONSTRAINT "guardianship_policies_withdrawal_ck" CHECK (("auth"."guardianship_policies"."state" = 'withdrawn') = ("auth"."guardianship_policies"."withdrawal_ref" is not null)),
	CONSTRAINT "guardianship_policies_hash_ck" CHECK ("auth"."guardianship_policies"."body_sha256" = encode(sha256(convert_to("auth"."guardianship_policies"."canonical_body", 'UTF8')), 'hex')),
	CONSTRAINT "guardianship_policies_body_ck" CHECK (octet_length("auth"."guardianship_policies"."canonical_body") <= 32768 and ("auth"."guardianship_policies"."canonical_body"::jsonb->>'policyVersion') is not null and "auth"."guardianship_policies"."canonical_body"::jsonb->>'policyVersion' = "auth"."guardianship_policies"."policy_version")
);
--> statement-breakpoint
CREATE TABLE "auth"."guardianship_policy_reviews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"body_sha256" text NOT NULL,
	"reviewed_by" uuid NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	"previous_policy_id" uuid,
	CONSTRAINT "guardianship_policy_reviews_request_uq" UNIQUE("request_id"),
	CONSTRAINT "guardianship_policy_reviews_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "guardianship_policy_reviews_identity_uq" UNIQUE("id","policy_id","body_sha256"),
	CONSTRAINT "guardianship_policy_reviews_body_uq" UNIQUE("policy_id","body_sha256"),
	CONSTRAINT "guardianship_policy_reviews_previous_ck" CHECK ("auth"."guardianship_policy_reviews"."previous_policy_id" is null or "auth"."guardianship_policy_reviews"."previous_policy_id" <> "auth"."guardianship_policy_reviews"."policy_id")
);
--> statement-breakpoint
CREATE TABLE "auth"."guardianship_policy_withdrawals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"body_sha256" text NOT NULL,
	"withdrawn_by" uuid NOT NULL,
	"withdrawn_at" timestamp with time zone NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "guardianship_policy_withdrawals_request_uq" UNIQUE("request_id"),
	CONSTRAINT "guardianship_policy_withdrawals_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "guardianship_policy_withdrawals_identity_uq" UNIQUE("id","policy_id","body_sha256"),
	CONSTRAINT "guardianship_policy_withdrawals_reason_ck" CHECK ("auth"."guardianship_policy_withdrawals"."reason" in ('incorrect_policy','normative_review','retired'))
);
--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policies" ADD CONSTRAINT "guardianship_policies_review_fk" FOREIGN KEY ("publication_ref","id","body_sha256") REFERENCES "auth"."guardianship_policy_reviews"("id","policy_id","body_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policies" ADD CONSTRAINT "guardianship_policies_withdrawal_fk" FOREIGN KEY ("withdrawal_ref","id","body_sha256") REFERENCES "auth"."guardianship_policy_withdrawals"("id","policy_id","body_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policy_reviews" ADD CONSTRAINT "guardianship_policy_reviews_policy_id_guardianship_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."guardianship_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policy_reviews" ADD CONSTRAINT "guardianship_policy_reviews_previous_policy_id_guardianship_policies_id_fk" FOREIGN KEY ("previous_policy_id") REFERENCES "auth"."guardianship_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policy_reviews" ADD CONSTRAINT "guardianship_policy_reviews_body_fk" FOREIGN KEY ("policy_id","body_sha256") REFERENCES "auth"."guardianship_policies"("id","body_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policy_withdrawals" ADD CONSTRAINT "guardianship_policy_withdrawals_policy_id_guardianship_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."guardianship_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardianship_policy_withdrawals" ADD CONSTRAINT "guardianship_policy_withdrawals_body_fk" FOREIGN KEY ("policy_id","body_sha256") REFERENCES "auth"."guardianship_policy_reviews"("policy_id","body_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "guardianship_policies_published_uq" ON "auth"."guardianship_policies" USING btree ((true)) WHERE "auth"."guardianship_policies"."state" = 'published';