CREATE TABLE "catalog"."family_price_approvals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"scope" text NOT NULL,
	"source_sha256" text NOT NULL,
	"offer_ids" jsonb NOT NULL,
	"document_url" text NOT NULL,
	"document_sha256" text NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	"revoke_reason" text,
	CONSTRAINT "family_price_approval_kind_ck" CHECK ("catalog"."family_price_approvals"."kind" in ('pricing', 'delivery_qualification')),
	CONSTRAINT "family_price_approval_scope_ck" CHECK ("catalog"."family_price_approvals"."scope" in ('homologation', 'sale')),
	CONSTRAINT "family_price_approval_state_ck" CHECK ("catalog"."family_price_approvals"."state" in ('active', 'revoked')),
	CONSTRAINT "family_price_approval_revocation_ck" CHECK (("catalog"."family_price_approvals"."state" = 'active' and "catalog"."family_price_approvals"."revoked_at" is null and "catalog"."family_price_approvals"."revoked_by" is null and "catalog"."family_price_approvals"."revoke_reason" is null) or ("catalog"."family_price_approvals"."state" = 'revoked' and "catalog"."family_price_approvals"."revoked_at" is not null and "catalog"."family_price_approvals"."revoked_by" is not null and "catalog"."family_price_approvals"."revoke_reason" is not null))
);
--> statement-breakpoint
CREATE INDEX "family_price_approval_source_idx" ON "catalog"."family_price_approvals" USING btree ("source_sha256","state");