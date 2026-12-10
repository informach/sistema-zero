CREATE TABLE "members"."learner_removal_peer_progress" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"stage" integer NOT NULL,
	"deleted" jsonb NOT NULL,
	"queued" jsonb NOT NULL,
	"retained" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learner_removal_peer_progress_ck" CHECK ("members"."learner_removal_peer_progress"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."learner_removal_peer_progress"."stage" >= 1 and jsonb_typeof("members"."learner_removal_peer_progress"."deleted")='object' and jsonb_typeof("members"."learner_removal_peer_progress"."queued")='object' and jsonb_typeof("members"."learner_removal_peer_progress"."retained")='object')
);
