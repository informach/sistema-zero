CREATE TABLE "members"."legacy_creation_erasure_intents" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"scope" text NOT NULL,
	"account_id" uuid NOT NULL,
	"user_ids" uuid[] NOT NULL,
	"transaction_id" text DEFAULT pg_current_xact_id()::text NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	"updated_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "legacy_creation_erasure_intents_scope_ck" CHECK (("members"."legacy_creation_erasure_intents"."scope"='account_purge' and "members"."legacy_creation_erasure_intents"."account_id"=any("members"."legacy_creation_erasure_intents"."user_ids") and cardinality("members"."legacy_creation_erasure_intents"."user_ids") between 1 and 64 and array_position("members"."legacy_creation_erasure_intents"."user_ids",null) is null and "members"."legacy_creation_erasure_intents"."transaction_id" ~ '^[0-9]+$') is true)
);
--> statement-breakpoint
CREATE INDEX "legacy_creation_erasure_intents_transaction_idx" ON "members"."legacy_creation_erasure_intents" USING btree ("transaction_id");