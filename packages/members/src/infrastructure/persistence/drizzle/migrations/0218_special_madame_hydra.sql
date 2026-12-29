CREATE TABLE "members"."creation_history_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"plan_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"identity_hash" varchar(64) NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"state" text NOT NULL,
	"target_kind" text,
	"target_creator_account_snapshot_id" uuid,
	"request_hash" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_history_decisions_key_uq" UNIQUE("id","user_id","physical_audience","scope","tool","scope_ref"),
	CONSTRAINT "creation_history_decisions_binding_uq" UNIQUE("id","user_id","physical_audience","scope","tool","scope_ref","target_kind","target_creator_account_snapshot_id","source_hash"),
	CONSTRAINT "creation_history_decisions_record_check" CHECK ((jsonb_typeof("members"."creation_history_decisions"."record")='object') is true),
	CONSTRAINT "creation_history_decisions_hash_check" CHECK ("members"."creation_history_decisions"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_decisions"."record_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_decisions"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_decisions"."identity_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "creation_history_decisions_target_check" CHECK ((("members"."creation_history_decisions"."state"='retained_review' and "members"."creation_history_decisions"."target_kind" is null and "members"."creation_history_decisions"."target_creator_account_snapshot_id" is null) or ("members"."creation_history_decisions"."state"='assigned' and "members"."creation_history_decisions"."target_creator_account_snapshot_id" is not null and (("members"."creation_history_decisions"."target_kind"='adult_account' and "members"."creation_history_decisions"."target_creator_account_snapshot_id"="members"."creation_history_decisions"."user_id") or "members"."creation_history_decisions"."target_kind"='learner_profile'))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_history_heads" (
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"decision_id" uuid NOT NULL,
	"updated_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_history_heads_pk" PRIMARY KEY("user_id","physical_audience","scope","tool","scope_ref")
);
--> statement-breakpoint
CREATE TABLE "members"."creation_history_items" (
	"plan_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"summary" jsonb NOT NULL,
	"summary_hash" varchar(64) NOT NULL,
	CONSTRAINT "creation_history_items_pk" PRIMARY KEY("plan_id","key_hash"),
	CONSTRAINT "creation_history_items_snapshot_uq" UNIQUE("plan_id","user_id","physical_audience","scope","tool","scope_ref","source_hash"),
	CONSTRAINT "creation_history_items_json_check" CHECK ((jsonb_typeof("members"."creation_history_items"."summary")='object') is true),
	CONSTRAINT "creation_history_items_hash_check" CHECK ("members"."creation_history_items"."key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_items"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_items"."summary_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "creation_history_items_scope_check" CHECK (("members"."creation_history_items"."physical_audience" in ('adult','kids') and (("members"."creation_history_items"."scope"='inventory' and "members"."creation_history_items"."scope_ref"='') or ("members"."creation_history_items"."scope"='item' and length("members"."creation_history_items"."scope_ref")>0) or ("members"."creation_history_items"."scope"='causal_unit' and "members"."creation_history_items"."tool"='pinta' and "members"."creation_history_items"."scope_ref" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_history_plans" (
	"id" uuid PRIMARY KEY NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_history_plans_record_check" CHECK ((jsonb_typeof("members"."creation_history_plans"."record")='object') is true),
	CONSTRAINT "creation_history_plans_hash_check" CHECK ("members"."creation_history_plans"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_plans"."record_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_controls" (
	"id" text PRIMARY KEY NOT NULL,
	"mode" text DEFAULT 'legacy' NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"operation_id" uuid,
	CONSTRAINT "creation_source_controls_state_check" CHECK (("members"."creation_source_controls"."id"='creations' and (("members"."creation_source_controls"."mode"='legacy' and "members"."creation_source_controls"."version"=0 and "members"."creation_source_controls"."operation_id" is null) or ("members"."creation_source_controls"."mode" in ('frozen','canonical') and "members"."creation_source_controls"."version">0 and "members"."creation_source_controls"."operation_id" is not null))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"mode" text NOT NULL,
	"version" integer NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_source_operations_state_uq" UNIQUE("id","mode","version"),
	CONSTRAINT "creation_source_operations_state_check" CHECK ("members"."creation_source_operations"."mode"='frozen' and "members"."creation_source_operations"."version"=1),
	CONSTRAINT "creation_source_operations_record_check" CHECK ((jsonb_typeof("members"."creation_source_operations"."record")='object') is true),
	CONSTRAINT "creation_source_operations_hash_check" CHECK ("members"."creation_source_operations"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_operations"."record_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."creation_history_decisions" ADD CONSTRAINT "creation_history_decision_item_fk" FOREIGN KEY ("plan_id","user_id","physical_audience","scope","tool","scope_ref","source_hash") REFERENCES "members"."creation_history_items"("plan_id","user_id","physical_audience","scope","tool","scope_ref","source_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_history_heads" ADD CONSTRAINT "creation_history_head_decision_fk" FOREIGN KEY ("decision_id","user_id","physical_audience","scope","tool","scope_ref") REFERENCES "members"."creation_history_decisions"("id","user_id","physical_audience","scope","tool","scope_ref") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_history_items" ADD CONSTRAINT "creation_history_items_plan_id_creation_history_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "members"."creation_history_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_controls" ADD CONSTRAINT "creation_source_control_operation_fk" FOREIGN KEY ("operation_id","mode","version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_bindings" ADD CONSTRAINT "creation_binding_decision_fk" FOREIGN KEY ("decision_id","user_id","physical_audience","scope","tool","scope_ref","subject_kind","creator_account_snapshot_id","source_hash") REFERENCES "members"."creation_history_decisions"("id","user_id","physical_audience","scope","tool","scope_ref","target_kind","target_creator_account_snapshot_id","source_hash") ON DELETE no action ON UPDATE no action;