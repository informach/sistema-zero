CREATE TABLE "hub"."learner_attachment_cleanups" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"prefix" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "hub_learner_attachment_prefix_ck" CHECK ("hub"."learner_attachment_cleanups"."prefix" = concat('hub/', "hub"."learner_attachment_cleanups"."profile_id"::text, '/') and "hub"."learner_attachment_cleanups"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hub"."learner_removal_peer_receipts" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"completed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "hub_learner_removal_receipts_ck" CHECK ("hub"."learner_removal_peer_receipts"."request_hash" ~ '^[a-f0-9]{64}$' and jsonb_typeof("hub"."learner_removal_peer_receipts"."receipt")='object')
);
