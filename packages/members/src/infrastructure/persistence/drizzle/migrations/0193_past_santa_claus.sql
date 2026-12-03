CREATE TABLE "members"."conversation_source_controls" (
	"source" text PRIMARY KEY NOT NULL,
	"mode" text NOT NULL,
	"version" integer NOT NULL,
	"operation_id" uuid,
	CONSTRAINT "conversation_source_controls_state_check" CHECK ("members"."conversation_source_controls"."source"='teacher-conversations-v1' and "members"."conversation_source_controls"."mode" in ('legacy','frozen','canonical') and (("members"."conversation_source_controls"."version"=0 and "members"."conversation_source_controls"."mode"='legacy' and "members"."conversation_source_controls"."operation_id" is null) or ("members"."conversation_source_controls"."version">0 and "members"."conversation_source_controls"."operation_id" is not null)))
);
--> statement-breakpoint
CREATE TABLE "members"."conversation_source_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"expected_version" integer NOT NULL,
	"version" integer NOT NULL,
	"mode" text NOT NULL,
	"command" jsonb NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_snapshot_id" uuid NOT NULL,
	"actor_version" integer NOT NULL,
	"actor_role" text NOT NULL,
	"authority_checked_at" timestamp with time zone NOT NULL,
	"authority_valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "conversation_source_operations_version_uq" UNIQUE("source","version","mode","id"),
	CONSTRAINT "conversation_source_operations_source_version_uq" UNIQUE("source","version"),
	CONSTRAINT "conversation_source_operations_state_check" CHECK ("members"."conversation_source_operations"."source"='teacher-conversations-v1' and "members"."conversation_source_operations"."mode" in ('legacy','frozen','canonical') and "members"."conversation_source_operations"."expected_version">=0 and "members"."conversation_source_operations"."version">0 and "members"."conversation_source_operations"."version"="members"."conversation_source_operations"."expected_version"+1),
	CONSTRAINT "conversation_source_operations_hash_check" CHECK ("members"."conversation_source_operations"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "conversation_source_operations_actor_check" CHECK ("members"."conversation_source_operations"."actor_version">=0 and "members"."conversation_source_operations"."actor_role" in ('admin','superadmin') and "members"."conversation_source_operations"."created_at">="members"."conversation_source_operations"."authority_checked_at" and "members"."conversation_source_operations"."created_at"<"members"."conversation_source_operations"."authority_valid_until" and "members"."conversation_source_operations"."authority_valid_until"<="members"."conversation_source_operations"."authority_checked_at"+interval '2 seconds')
);
--> statement-breakpoint
ALTER TABLE "members"."conversation_source_controls" ADD CONSTRAINT "conversation_source_controls_operation_fk" FOREIGN KEY ("source","version","mode","operation_id") REFERENCES "members"."conversation_source_operations"("source","version","mode","id") ON DELETE restrict ON UPDATE no action;