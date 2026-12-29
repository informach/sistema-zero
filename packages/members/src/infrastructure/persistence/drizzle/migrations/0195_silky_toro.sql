CREATE TABLE "members"."conversation_history_backups" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source_version" text NOT NULL,
	"plan_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"source_user_id" uuid NOT NULL,
	"classification_plan_id" uuid NOT NULL,
	"classification_id" uuid NOT NULL,
	"freeze_version" integer NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"identity_hash" varchar(64) NOT NULL,
	"identity_records" jsonb NOT NULL,
	"command" jsonb NOT NULL,
	"payload" jsonb,
	"message_count" integer NOT NULL,
	"staff_read_count" integer NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_snapshot_id" uuid NOT NULL,
	"actor_version" integer NOT NULL,
	"actor_role" text NOT NULL,
	"authority_checked_at" timestamp with time zone NOT NULL,
	"authority_valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"purged_at" timestamp with time zone,
	"purge_reason" text,
	"purge_operation_id" uuid,
	CONSTRAINT "conversation_history_backups_state_check" CHECK ("members"."conversation_history_backups"."source_version"='teacher-conversations-v1' and "members"."conversation_history_backups"."freeze_version">0 and "members"."conversation_history_backups"."message_count">=0 and "members"."conversation_history_backups"."staff_read_count">=0 and (("members"."conversation_history_backups"."payload" is not null and "members"."conversation_history_backups"."purged_at" is null and "members"."conversation_history_backups"."purge_reason" is null and "members"."conversation_history_backups"."purge_operation_id" is null) or ("members"."conversation_history_backups"."payload" is null and "members"."conversation_history_backups"."purged_at" is not null and "members"."conversation_history_backups"."purge_reason" is not null and (("members"."conversation_history_backups"."purge_reason"='retention' and "members"."conversation_history_backups"."purge_operation_id" is null and "members"."conversation_history_backups"."purged_at">="members"."conversation_history_backups"."expires_at") or ("members"."conversation_history_backups"."purge_reason"='erasure' and "members"."conversation_history_backups"."purge_operation_id" is not null and "members"."conversation_history_backups"."purged_at">="members"."conversation_history_backups"."created_at"))))),
	CONSTRAINT "conversation_history_backups_retention_check" CHECK ("members"."conversation_history_backups"."expires_at">="members"."conversation_history_backups"."created_at"+interval '24 hours' and "members"."conversation_history_backups"."expires_at"<="members"."conversation_history_backups"."created_at"+interval '720 hours'),
	CONSTRAINT "conversation_history_backups_hash_check" CHECK ("members"."conversation_history_backups"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_backups"."source_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_backups"."identity_hash" ~ '^[a-f0-9]{64}$' and ("members"."conversation_history_backups"."payload" is null or encode(sha256(convert_to("members"."conversation_history_backups"."payload"::text,'UTF8')),'hex')="members"."conversation_history_backups"."source_hash")),
	CONSTRAINT "conversation_history_backups_payload_check" CHECK ("members"."conversation_history_backups"."payload" is null or (coalesce(jsonb_typeof("members"."conversation_history_backups"."payload"),'')='object' and coalesce(jsonb_typeof("members"."conversation_history_backups"."payload"->'thread'),'')='object' and coalesce("members"."conversation_history_backups"."payload"->'thread'->>'id','')="members"."conversation_history_backups"."conversation_id"::text and coalesce("members"."conversation_history_backups"."payload"->'thread'->>'user_id','')="members"."conversation_history_backups"."source_user_id"::text and coalesce(jsonb_typeof("members"."conversation_history_backups"."payload"->'messages'),'')='array' and coalesce(jsonb_typeof("members"."conversation_history_backups"."payload"->'staffReads'),'')='array' and jsonb_array_length("members"."conversation_history_backups"."payload"->'messages')="members"."conversation_history_backups"."message_count" and jsonb_array_length("members"."conversation_history_backups"."payload"->'staffReads')="members"."conversation_history_backups"."staff_read_count")),
	CONSTRAINT "conversation_history_backups_identity_check" CHECK (jsonb_typeof("members"."conversation_history_backups"."identity_records")='array' and jsonb_array_length("members"."conversation_history_backups"."identity_records")=1),
	CONSTRAINT "conversation_history_backups_actor_check" CHECK ("members"."conversation_history_backups"."actor_version">=0 and "members"."conversation_history_backups"."actor_role" in ('admin','superadmin') and "members"."conversation_history_backups"."created_at">="members"."conversation_history_backups"."authority_checked_at" and "members"."conversation_history_backups"."created_at"<"members"."conversation_history_backups"."authority_valid_until" and "members"."conversation_history_backups"."authority_valid_until"<="members"."conversation_history_backups"."authority_checked_at"+interval '2 seconds')
);
--> statement-breakpoint
ALTER TABLE "members"."conversation_history_backups" ADD CONSTRAINT "conversation_history_backups_item_fk" FOREIGN KEY ("plan_id","conversation_id") REFERENCES "members"."conversation_history_items"("plan_id","conversation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."conversation_history_backups" ADD CONSTRAINT "conversation_history_backups_classification_fk" FOREIGN KEY ("classification_plan_id","conversation_id","classification_id") REFERENCES "members"."conversation_history_classifications"("plan_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_history_backups_expiry_idx" ON "members"."conversation_history_backups" USING btree ("expires_at","id") WHERE "members"."conversation_history_backups"."payload" is not null;