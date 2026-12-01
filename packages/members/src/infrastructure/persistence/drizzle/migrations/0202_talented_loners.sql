CREATE TABLE "members"."adult_removal_peer_receipts" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"target_account_id" uuid NOT NULL,
	"purpose_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"record" jsonb NOT NULL,
	"receipt_hash" text NOT NULL,
	"completed_at" timestamp (6) with time zone NOT NULL
);
