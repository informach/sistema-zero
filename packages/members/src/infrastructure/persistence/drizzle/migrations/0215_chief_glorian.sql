CREATE TABLE "members"."adult_namespace_purge_artifacts" (
	"operation_id" uuid NOT NULL,
	"target_account_id" uuid NOT NULL,
	"transaction_id" text DEFAULT pg_current_xact_id()::text NOT NULL,
	"purpose_hash" varchar(64) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"kind" text NOT NULL,
	"artifact_id" uuid NOT NULL,
	"recipient_profile_id" uuid NOT NULL,
	"original_hash" varchar(64) NOT NULL,
	"redacted_hash" varchar(64) NOT NULL,
	"field_count" smallint NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_namespace_purge_artifacts_operation_id_kind_artifact_id_recipient_profile_id_pk" PRIMARY KEY("operation_id","kind","artifact_id","recipient_profile_id"),
	CONSTRAINT "adult_namespace_purge_artifacts_kind_check" CHECK ("members"."adult_namespace_purge_artifacts"."kind"='legacy_broadcast_account_contact' and "members"."adult_namespace_purge_artifacts"."field_count" between 1 and 2),
	CONSTRAINT "adult_namespace_purge_artifacts_hash_check" CHECK ("members"."adult_namespace_purge_artifacts"."original_hash" ~ '^[a-f0-9]{64}$' and "members"."adult_namespace_purge_artifacts"."redacted_hash" ~ '^[a-f0-9]{64}$' and "members"."adult_namespace_purge_artifacts"."original_hash"<>"members"."adult_namespace_purge_artifacts"."redacted_hash")
);
--> statement-breakpoint
ALTER TABLE "members"."adult_namespace_purge_artifacts" ADD CONSTRAINT "adult_namespace_purge_artifacts_intent_fk" FOREIGN KEY ("operation_id","target_account_id","transaction_id","purpose_hash","request_hash") REFERENCES "members"."conversation_adult_purge_intents"("operation_id","target_account_id","transaction_id","purpose_hash","request_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "adult_namespace_purge_artifacts_target_idx" ON "members"."adult_namespace_purge_artifacts" USING btree ("target_account_id","kind");