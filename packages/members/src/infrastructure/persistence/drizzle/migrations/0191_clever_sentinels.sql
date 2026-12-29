CREATE TABLE "members"."conversation_history_items" (
	"plan_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"source_user_id" uuid NOT NULL,
	"historical_account_id" uuid,
	"audience" "members"."course_audience" NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"message_count" integer NOT NULL,
	"staff_read_count" integer NOT NULL,
	CONSTRAINT "conversation_history_items_plan_id_conversation_id_pk" PRIMARY KEY("plan_id","conversation_id"),
	CONSTRAINT "conversation_history_items_hash_check" CHECK ("members"."conversation_history_items"."source_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "conversation_history_items_counts_check" CHECK ("members"."conversation_history_items"."message_count">=0 and "members"."conversation_history_items"."staff_read_count">=0)
);
--> statement-breakpoint
CREATE TABLE "members"."conversation_history_plans" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source_version" varchar(40) NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_snapshot_id" uuid NOT NULL,
	"actor_version" integer NOT NULL,
	"command" jsonb NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"after_id" uuid,
	"upper_bound" uuid,
	"item_count" integer NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "conversation_history_plans_source_check" CHECK ("members"."conversation_history_plans"."source_version"='teacher-conversations-v1'),
	CONSTRAINT "conversation_history_plans_actor_version_check" CHECK ("members"."conversation_history_plans"."actor_version">=0),
	CONSTRAINT "conversation_history_plans_count_check" CHECK ("members"."conversation_history_plans"."item_count" between 0 and 200),
	CONSTRAINT "conversation_history_plans_bounds_check" CHECK (("members"."conversation_history_plans"."item_count"=0 and "members"."conversation_history_plans"."upper_bound" is null) or ("members"."conversation_history_plans"."item_count">0 and "members"."conversation_history_plans"."upper_bound" is not null and ("members"."conversation_history_plans"."after_id" is null or "members"."conversation_history_plans"."upper_bound">"members"."conversation_history_plans"."after_id"))),
	CONSTRAINT "conversation_history_plans_hash_check" CHECK ("members"."conversation_history_plans"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."conversation_history_plans"."source_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."conversation_history_items" ADD CONSTRAINT "conversation_history_items_plan_id_conversation_history_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "members"."conversation_history_plans"("id") ON DELETE cascade ON UPDATE no action;