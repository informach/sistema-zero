CREATE TABLE "members"."journey_history_conversion_rows" (
	"run_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"table_name" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"key_before" jsonb NOT NULL,
	"key_after" jsonb NOT NULL,
	"original" jsonb NOT NULL,
	CONSTRAINT "journey_history_conversion_rows_pk" PRIMARY KEY("run_id","seq")
);
--> statement-breakpoint
CREATE TABLE "members"."journey_history_conversion_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"equivalences" jsonb NOT NULL,
	"counts" jsonb NOT NULL,
	"pending" jsonb NOT NULL,
	"actor" text NOT NULL,
	"applied_at" timestamp with time zone NOT NULL,
	"reverted_at" timestamp with time zone,
	"revert_counts" jsonb,
	CONSTRAINT "journey_history_conversion_runs_state_check" CHECK ("members"."journey_history_conversion_runs"."state" in ('applied', 'reverted')),
	CONSTRAINT "journey_history_conversion_runs_revert_check" CHECK (("members"."journey_history_conversion_runs"."state" = 'reverted') = ("members"."journey_history_conversion_runs"."reverted_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "members"."journey_history_conversion_rows" ADD CONSTRAINT "journey_history_conversion_rows_run_id_journey_history_conversion_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "members"."journey_history_conversion_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journey_history_conversion_rows_subject_idx" ON "members"."journey_history_conversion_rows" USING btree ("subject_id");