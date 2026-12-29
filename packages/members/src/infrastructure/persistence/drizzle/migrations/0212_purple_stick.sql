CREATE TABLE "members"."conversation_adult_purge_intents" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"target_account_id" uuid NOT NULL,
	"purpose_hash" varchar(64) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"transaction_id" text DEFAULT pg_current_xact_id()::text NOT NULL,
	"purpose_checked_at" timestamp with time zone NOT NULL,
	"purpose_valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "conversation_adult_purge_intents_target_uq" UNIQUE("operation_id","target_account_id"),
	CONSTRAINT "conversation_adult_purge_intents_hash_check" CHECK ("members"."conversation_adult_purge_intents"."purpose_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_adult_purge_intents"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "conversation_adult_purge_intents_window_check" CHECK ("members"."conversation_adult_purge_intents"."created_at">="members"."conversation_adult_purge_intents"."purpose_checked_at" and "members"."conversation_adult_purge_intents"."created_at"<"members"."conversation_adult_purge_intents"."purpose_valid_until" and "members"."conversation_adult_purge_intents"."purpose_valid_until"<="members"."conversation_adult_purge_intents"."purpose_checked_at"+interval '2 seconds')
);
--> statement-breakpoint
CREATE TABLE "members"."conversation_adult_purge_roots" (
	"conversation_id" uuid PRIMARY KEY NOT NULL,
	"operation_id" uuid NOT NULL,
	"target_account_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"import_id" uuid,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	CONSTRAINT "conversation_adult_purge_roots_import_uq" UNIQUE("import_id"),
	CONSTRAINT "conversation_adult_purge_roots_state_check" CHECK ("members"."conversation_adult_purge_roots"."kind" in ('native','imported') and (("members"."conversation_adult_purge_roots"."kind"='imported')=("members"."conversation_adult_purge_roots"."import_id" is not null))),
	CONSTRAINT "conversation_adult_purge_roots_hash_check" CHECK ("members"."conversation_adult_purge_roots"."record_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "conversation_adult_purge_roots_record_check" CHECK ("members"."conversation_adult_purge_roots"."record"->>'version'='members-conversation-erasure-v1' and "members"."conversation_adult_purge_roots"."record"->>'namespace'='adult_account' and "members"."conversation_adult_purge_roots"."record"->>'operationId'="members"."conversation_adult_purge_roots"."operation_id"::text and "members"."conversation_adult_purge_roots"."record"->>'conversationId'="members"."conversation_adult_purge_roots"."conversation_id"::text and "members"."conversation_adult_purge_roots"."record"->>'targetAccountId'="members"."conversation_adult_purge_roots"."target_account_id"::text and "members"."conversation_adult_purge_roots"."record"->>'kind'="members"."conversation_adult_purge_roots"."kind")
);
--> statement-breakpoint
ALTER TABLE "members"."conversation_adult_purge_roots" ADD CONSTRAINT "conversation_adult_purge_roots_intent_fk" FOREIGN KEY ("operation_id","target_account_id") REFERENCES "members"."conversation_adult_purge_intents"("operation_id","target_account_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_adult_purge_intents_target_idx" ON "members"."conversation_adult_purge_intents" USING btree ("target_account_id");--> statement-breakpoint
CREATE INDEX "conversation_adult_purge_roots_target_idx" ON "members"."conversation_adult_purge_roots" USING btree ("target_account_id","conversation_id");