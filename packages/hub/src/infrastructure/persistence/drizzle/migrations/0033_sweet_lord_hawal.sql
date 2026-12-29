CREATE TABLE "hub"."community_agreement_receipts" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"account_id" uuid NOT NULL,
	"auth_created_at_utc6" text NOT NULL,
	"version" text NOT NULL,
	"document_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"receipt_hash" text NOT NULL,
	"accepted_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "community_agreement_adult_ck" CHECK ("hub"."community_agreement_receipts"."subject_kind"='adult_account'),
	CONSTRAINT "community_agreement_generation_ck" CHECK ("hub"."community_agreement_receipts"."auth_created_at_utc6" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$' and isfinite("hub"."community_agreement_receipts"."auth_created_at_utc6"::timestamptz)),
	CONSTRAINT "community_agreement_hashes_ck" CHECK ("hub"."community_agreement_receipts"."document_hash" ~ '^[0-9a-f]{64}$' and "hub"."community_agreement_receipts"."request_hash" ~ '^[0-9a-f]{64}$' and "hub"."community_agreement_receipts"."receipt_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "community_agreement_date_ck" CHECK (isfinite("hub"."community_agreement_receipts"."accepted_at") and "hub"."community_agreement_receipts"."accepted_at" >= "hub"."community_agreement_receipts"."auth_created_at_utc6"::timestamptz),
	CONSTRAINT "community_agreement_version_ck" CHECK (length("hub"."community_agreement_receipts"."version") between 1 and 120)
);
--> statement-breakpoint
CREATE INDEX "community_agreement_subject_idx" ON "hub"."community_agreement_receipts" USING btree ("account_id","auth_created_at_utc6","version");