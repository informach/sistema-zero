CREATE TABLE "institutions"."profile_merge_receipts" (
	"run_id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid,
	"source_profile_id" uuid NOT NULL,
	"target_profile_id" uuid NOT NULL,
	"state" text NOT NULL,
	"consent_hash" text NOT NULL,
	"inventory_hash" text,
	"rows" jsonb NOT NULL,
	"apply_receipt" jsonb,
	"revert_receipt" jsonb,
	"applied_at" timestamp (6) with time zone,
	"reverted_at" timestamp (6) with time zone,
	CONSTRAINT "profile_merge_receipts_state_check" CHECK ("institutions"."profile_merge_receipts"."state" in ('applied','reverted') and ("institutions"."profile_merge_receipts"."state" = 'reverted') = ("institutions"."profile_merge_receipts"."reverted_at" is not null) and "institutions"."profile_merge_receipts"."consent_hash" ~ '^[0-9a-f]{64}$' and "institutions"."profile_merge_receipts"."source_profile_id" <> "institutions"."profile_merge_receipts"."target_profile_id")
);
--> statement-breakpoint
CREATE INDEX "profile_merge_receipts_source_idx" ON "institutions"."profile_merge_receipts" USING btree ("source_profile_id");