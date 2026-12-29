CREATE TABLE "auth"."consent_policy_reviews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy_id" uuid NOT NULL,
	"text_sha256" text NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"reviewed_by" uuid NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	"acknowledged" boolean NOT NULL,
	"previous_policy_id" uuid,
	CONSTRAINT "consent_policy_reviews_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "consent_policy_reviews_request_uq" UNIQUE("reviewed_by","request_id"),
	CONSTRAINT "consent_policy_review_receipt_uq" UNIQUE("id","policy_id","text_sha256","reviewed_by","reviewed_at"),
	CONSTRAINT "consent_policy_reviews_ack_ck" CHECK ("auth"."consent_policy_reviews"."acknowledged" = true),
	CONSTRAINT "consent_policy_reviews_hash_ck" CHECK ("auth"."consent_policy_reviews"."text_sha256" ~ '^[0-9a-f]{64}$' and "auth"."consent_policy_reviews"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "consent_policy_reviews_previous_ck" CHECK ("auth"."consent_policy_reviews"."previous_policy_id" is null or "auth"."consent_policy_reviews"."previous_policy_id" <> "auth"."consent_policy_reviews"."policy_id")
);
--> statement-breakpoint
ALTER TABLE "auth"."consent_policy_reviews" ADD CONSTRAINT "consent_policy_reviews_policy_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."consent_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."consent_policy_reviews" ADD CONSTRAINT "consent_policy_reviews_previous_fk" FOREIGN KEY ("previous_policy_id") REFERENCES "auth"."consent_policies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD CONSTRAINT "consent_policies_review_receipt_fk" FOREIGN KEY ("publication_ref","id","text_sha256","published_by","published_at") REFERENCES "auth"."consent_policy_reviews"("id","policy_id","text_sha256","reviewed_by","reviewed_at") ON DELETE restrict ON UPDATE no action;