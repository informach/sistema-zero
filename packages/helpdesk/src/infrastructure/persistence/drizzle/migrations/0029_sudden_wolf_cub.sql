CREATE TABLE "helpdesk"."learner_removal_peer_receipts" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"completed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "helpdesk_learner_removal_receipts_ck" CHECK ("helpdesk"."learner_removal_peer_receipts"."request_hash" ~ '^[a-f0-9]{64}$' and jsonb_typeof("helpdesk"."learner_removal_peer_receipts"."receipt")='object')
);
