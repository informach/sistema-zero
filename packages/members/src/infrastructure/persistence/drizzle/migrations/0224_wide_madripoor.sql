CREATE TABLE "members"."hub_moderation_delivery_receipts" (
	"delivery_id" uuid PRIMARY KEY NOT NULL,
	"payload_hash" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"subject_created_at" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"receipt_hash" varchar(64) NOT NULL,
	"completed_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "hub_moderation_receipts_subject_ck" CHECK ("members"."hub_moderation_delivery_receipts"."subject_kind"='learner_profile' and "members"."hub_moderation_delivery_receipts"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'),
	CONSTRAINT "hub_moderation_receipts_hash_ck" CHECK ("members"."hub_moderation_delivery_receipts"."payload_hash" ~ '^[a-f0-9]{64}$' and "members"."hub_moderation_delivery_receipts"."source_hash" ~ '^[a-f0-9]{64}$' and "members"."hub_moderation_delivery_receipts"."receipt_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE INDEX "hub_moderation_receipts_subject_idx" ON "members"."hub_moderation_delivery_receipts" USING btree ("subject_kind","subject_id");