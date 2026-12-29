CREATE TABLE "members"."profile_merge_rows" (
	"run_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"table_name" text NOT NULL,
	"op" text NOT NULL,
	"original" jsonb,
	"after" jsonb,
	CONSTRAINT "profile_merge_rows_pk" PRIMARY KEY("run_id","seq"),
	CONSTRAINT "profile_merge_rows_op_ck" CHECK ("members"."profile_merge_rows"."op" in ('to_target','to_source','swap_out','swap_in','creation_copy','creation_replace','object_copy','reward_adjust') and "members"."profile_merge_rows"."seq" > 0)
);
--> statement-breakpoint
CREATE TABLE "members"."profile_merge_runs" (
	"run_id" uuid PRIMARY KEY NOT NULL,
	"source_profile_id" uuid NOT NULL,
	"target_profile_id" uuid NOT NULL,
	"state" text NOT NULL,
	"consent_hash" text NOT NULL,
	"inventory_hash" text,
	"reward_deltas" jsonb NOT NULL,
	"apply_receipt" jsonb,
	"revert_receipt" jsonb,
	"applied_at" timestamp (6) with time zone,
	"reverted_at" timestamp (6) with time zone,
	CONSTRAINT "profile_merge_runs_state_ck" CHECK ("members"."profile_merge_runs"."state" in ('applied','reverted') and ("members"."profile_merge_runs"."state" = 'reverted') = ("members"."profile_merge_runs"."reverted_at" is not null) and "members"."profile_merge_runs"."consent_hash" ~ '^[0-9a-f]{64}$' and "members"."profile_merge_runs"."source_profile_id" <> "members"."profile_merge_runs"."target_profile_id")
);
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD COLUMN "profile_merge_run_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."profile_merge_rows" ADD CONSTRAINT "profile_merge_rows_run_id_profile_merge_runs_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "members"."profile_merge_runs"("run_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_merge_runs_source_idx" ON "members"."profile_merge_runs" USING btree ("source_profile_id");--> statement-breakpoint
CREATE INDEX "profile_merge_runs_target_idx" ON "members"."profile_merge_runs" USING btree ("target_profile_id");