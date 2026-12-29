CREATE TABLE "auth"."consent_policy_withdrawals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"policy_id" uuid NOT NULL,
	"text_sha256" text NOT NULL,
	"withdrawn_by" uuid NOT NULL,
	"withdrawn_at" timestamp with time zone NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "consent_policy_withdrawals_policy_uq" UNIQUE("policy_id"),
	CONSTRAINT "consent_policy_withdrawals_request_uq" UNIQUE("withdrawn_by","request_id"),
	CONSTRAINT "consent_policy_withdrawals_hash_ck" CHECK ("auth"."consent_policy_withdrawals"."request_hash" ~ '^[0-9a-f]{64}$' and "auth"."consent_policy_withdrawals"."text_sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "consent_policy_withdrawals_reason_ck" CHECK ("auth"."consent_policy_withdrawals"."reason" in ('text_correction','policy_change','safety_review','publication_error'))
);
--> statement-breakpoint
ALTER TABLE "auth"."consent_policy_withdrawals" ADD CONSTRAINT "consent_policy_withdrawals_policy_id_consent_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "auth"."consent_policies"("id") ON DELETE restrict ON UPDATE no action;