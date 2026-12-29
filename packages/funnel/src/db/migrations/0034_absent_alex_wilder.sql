CREATE TABLE "funil"."course_credit_authorizations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"source_payment_id" uuid NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"grantee_account_id" uuid NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "course_credit_authorizations_accounts_check" CHECK ("funil"."course_credit_authorizations"."owner_account_id" <> "funil"."course_credit_authorizations"."grantee_account_id"),
	CONSTRAINT "course_credit_authorizations_revoked_check" CHECK ("funil"."course_credit_authorizations"."revoked_at" is null or "funil"."course_credit_authorizations"."revoked_at" >= "funil"."course_credit_authorizations"."granted_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "course_credit_authorizations_live_uq" ON "funil"."course_credit_authorizations" USING btree ("family_id","source_payment_id") WHERE "funil"."course_credit_authorizations"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "course_credit_authorizations_owner_idx" ON "funil"."course_credit_authorizations" USING btree ("owner_account_id");