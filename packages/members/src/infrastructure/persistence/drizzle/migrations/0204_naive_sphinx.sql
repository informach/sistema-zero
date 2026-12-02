CREATE TABLE "members"."learning_history_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"plan_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"plan_hash" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"identity_hash" varchar(64) NOT NULL,
	"identity_records" jsonb NOT NULL,
	"state" text NOT NULL,
	"creator_account_snapshot_id" uuid,
	"adult_lesson_count" integer NOT NULL,
	"learner_lesson_count" integer NOT NULL,
	"assignments" jsonb NOT NULL,
	"effects" jsonb NOT NULL,
	"learner_gate" boolean NOT NULL,
	"reason" varchar(2000) NOT NULL,
	"replaces_id" uuid,
	"actor_id" uuid NOT NULL,
	"actor_session_snapshot_id" uuid NOT NULL,
	"actor_version" integer NOT NULL,
	"actor_role" text NOT NULL,
	"authority_checked_at" timestamp with time zone NOT NULL,
	"authority_valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_history_decisions_identity_uq" UNIQUE("plan_id","subject_id","id"),
	CONSTRAINT "learning_history_decisions_state_check" CHECK (("members"."learning_history_decisions"."state"='needs_review' and "members"."learning_history_decisions"."adult_lesson_count"=0 and "members"."learning_history_decisions"."learner_lesson_count"=0 and "members"."learning_history_decisions"."creator_account_snapshot_id" is null and not "members"."learning_history_decisions"."learner_gate" and "members"."learning_history_decisions"."assignments"='[]'::jsonb and "members"."learning_history_decisions"."effects"='[]'::jsonb) or ("members"."learning_history_decisions"."state"='classified' and "members"."learning_history_decisions"."adult_lesson_count">=0 and "members"."learning_history_decisions"."learner_lesson_count">=0 and "members"."learning_history_decisions"."adult_lesson_count"+"members"."learning_history_decisions"."learner_lesson_count" between 1 and 2000 and jsonb_typeof("members"."learning_history_decisions"."assignments")='array' and jsonb_array_length("members"."learning_history_decisions"."assignments") between 1 and 2 and jsonb_array_length("members"."learning_history_decisions"."effects")="members"."learning_history_decisions"."adult_lesson_count"+"members"."learning_history_decisions"."learner_lesson_count" and "members"."learning_history_decisions"."learner_gate"=("members"."learning_history_decisions"."learner_lesson_count">0) and ("members"."learning_history_decisions"."learner_lesson_count"=0)=("members"."learning_history_decisions"."creator_account_snapshot_id" is null))),
	CONSTRAINT "learning_history_decisions_hash_check" CHECK ("members"."learning_history_decisions"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."learning_history_decisions"."plan_hash" ~ '^[a-f0-9]{64}$' and "members"."learning_history_decisions"."source_hash" ~ '^[a-f0-9]{64}$' and "members"."learning_history_decisions"."identity_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "learning_history_decisions_evidence_check" CHECK (jsonb_typeof("members"."learning_history_decisions"."identity_records")='array' and jsonb_array_length("members"."learning_history_decisions"."identity_records")=1),
	CONSTRAINT "learning_history_decisions_actor_check" CHECK ("members"."learning_history_decisions"."actor_version">=0 and "members"."learning_history_decisions"."actor_role" in ('admin','superadmin') and "members"."learning_history_decisions"."created_at">="members"."learning_history_decisions"."authority_checked_at" and "members"."learning_history_decisions"."created_at"<"members"."learning_history_decisions"."authority_valid_until" and "members"."learning_history_decisions"."authority_valid_until"<="members"."learning_history_decisions"."authority_checked_at"+interval '2 seconds'),
	CONSTRAINT "learning_history_decisions_reason_check" CHECK (char_length("members"."learning_history_decisions"."reason")>0)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_history_heads" (
	"subject_id" uuid PRIMARY KEY NOT NULL,
	"plan_id" uuid NOT NULL,
	"decision_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."learning_history_items" (
	"plan_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"lesson_count" integer NOT NULL,
	"lessons" jsonb NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	CONSTRAINT "learning_history_items_plan_id_subject_id_pk" PRIMARY KEY("plan_id","subject_id"),
	CONSTRAINT "learning_history_items_hash_check" CHECK ("members"."learning_history_items"."source_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "learning_history_items_lessons_check" CHECK ("members"."learning_history_items"."lesson_count">0 and jsonb_typeof("members"."learning_history_items"."lessons")='array' and jsonb_array_length("members"."learning_history_items"."lessons")="members"."learning_history_items"."lesson_count")
);
--> statement-breakpoint
CREATE TABLE "members"."learning_history_plans" (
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
	CONSTRAINT "learning_history_plans_source_check" CHECK ("members"."learning_history_plans"."source_version"='learning-lessons-v1'),
	CONSTRAINT "learning_history_plans_actor_version_check" CHECK ("members"."learning_history_plans"."actor_version">=0),
	CONSTRAINT "learning_history_plans_count_check" CHECK ("members"."learning_history_plans"."item_count" between 0 and 200),
	CONSTRAINT "learning_history_plans_bounds_check" CHECK (("members"."learning_history_plans"."item_count"=0 and "members"."learning_history_plans"."upper_bound" is null) or ("members"."learning_history_plans"."item_count">0 and "members"."learning_history_plans"."upper_bound" is not null and ("members"."learning_history_plans"."after_id" is null or "members"."learning_history_plans"."upper_bound">"members"."learning_history_plans"."after_id"))),
	CONSTRAINT "learning_history_plans_hash_check" CHECK ("members"."learning_history_plans"."request_hash" ~ '^[a-f0-9]{64}$' and "members"."learning_history_plans"."source_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."learning_history_decisions" ADD CONSTRAINT "learning_history_decisions_item_fk" FOREIGN KEY ("plan_id","subject_id") REFERENCES "members"."learning_history_items"("plan_id","subject_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_history_heads" ADD CONSTRAINT "learning_history_heads_decision_fk" FOREIGN KEY ("plan_id","subject_id","decision_id") REFERENCES "members"."learning_history_decisions"("plan_id","subject_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_history_items" ADD CONSTRAINT "learning_history_items_plan_id_learning_history_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "members"."learning_history_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learning_history_decisions_subject_idx" ON "members"."learning_history_decisions" USING btree ("subject_id");