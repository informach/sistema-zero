CREATE TABLE "members"."conversation_history_classification_heads" (
	"conversation_id" uuid PRIMARY KEY NOT NULL,
	"plan_id" uuid NOT NULL,
	"classification_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."conversation_history_classifications" (
	"id" uuid PRIMARY KEY NOT NULL,
	"plan_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"source_user_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"plan_hash" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"identity_hash" varchar(64) NOT NULL,
	"identity_records" jsonb NOT NULL,
	"state" text NOT NULL,
	"subject_kind" text,
	"creator_account_snapshot_id" uuid,
	"audience" "members"."course_audience" NOT NULL,
	"scope_key" varchar(200),
	"reason" varchar(2000) NOT NULL,
	"replaces_id" uuid,
	"actor_id" uuid NOT NULL,
	"actor_session_snapshot_id" uuid NOT NULL,
	"actor_version" integer NOT NULL,
	"actor_role" text NOT NULL,
	"authority_checked_at" timestamp with time zone NOT NULL,
	"authority_valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "conversation_history_classifications_identity_uq" UNIQUE("plan_id","conversation_id","id"),
	CONSTRAINT "conversation_history_classifications_state_check" CHECK (("members"."conversation_history_classifications"."state"='needs_review' and "members"."conversation_history_classifications"."subject_kind" is null and "members"."conversation_history_classifications"."creator_account_snapshot_id" is null and "members"."conversation_history_classifications"."scope_key" is null) or ("members"."conversation_history_classifications"."state"='classified' and "members"."conversation_history_classifications"."subject_kind" is not null and "members"."conversation_history_classifications"."subject_kind" in ('adult_account','learner_profile') and "members"."conversation_history_classifications"."creator_account_snapshot_id" is not null and "members"."conversation_history_classifications"."scope_key" is not null and "members"."conversation_history_classifications"."scope_key"='profile' and ("members"."conversation_history_classifications"."subject_kind"<>'adult_account' or "members"."conversation_history_classifications"."creator_account_snapshot_id"="members"."conversation_history_classifications"."source_user_id") and ("members"."conversation_history_classifications"."subject_kind"<>'learner_profile' or "members"."conversation_history_classifications"."audience"='kids'))),
	CONSTRAINT "conversation_history_classifications_hash_check" CHECK ("members"."conversation_history_classifications"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_classifications"."plan_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_classifications"."source_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_classifications"."identity_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "conversation_history_classifications_evidence_check" CHECK (jsonb_typeof("members"."conversation_history_classifications"."identity_records")='array' and jsonb_array_length("members"."conversation_history_classifications"."identity_records")=1),
	CONSTRAINT "conversation_history_classifications_actor_check" CHECK ("members"."conversation_history_classifications"."actor_version">=0 and "members"."conversation_history_classifications"."actor_role" in ('admin','superadmin') and "members"."conversation_history_classifications"."created_at">="members"."conversation_history_classifications"."authority_checked_at" and "members"."conversation_history_classifications"."created_at"<"members"."conversation_history_classifications"."authority_valid_until" and "members"."conversation_history_classifications"."authority_valid_until"<="members"."conversation_history_classifications"."authority_checked_at"+interval '2 seconds'),
	CONSTRAINT "conversation_history_classifications_reason_check" CHECK (char_length("members"."conversation_history_classifications"."reason")>0)
);
--> statement-breakpoint
ALTER TABLE "members"."conversation_history_classification_heads" ADD CONSTRAINT "conversation_history_classification_heads_decision_fk" FOREIGN KEY ("plan_id","conversation_id","classification_id") REFERENCES "members"."conversation_history_classifications"("plan_id","conversation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."conversation_history_classifications" ADD CONSTRAINT "conversation_history_classifications_item_fk" FOREIGN KEY ("plan_id","conversation_id") REFERENCES "members"."conversation_history_items"("plan_id","conversation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_history_classifications_subject_idx" ON "members"."conversation_history_classifications" USING btree ("subject_kind","source_user_id");