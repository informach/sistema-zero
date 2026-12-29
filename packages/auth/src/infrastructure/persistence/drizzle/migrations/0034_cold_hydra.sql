CREATE TABLE "auth"."family_identity_backfill_items" (
	"run_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"expected_account_user_id" uuid NOT NULL,
	"state" text NOT NULL,
	"reason" text,
	"family_id" uuid,
	"processed_at" timestamp with time zone,
	CONSTRAINT "family_identity_backfill_items_run_id_profile_id_pk" PRIMARY KEY("run_id","profile_id"),
	CONSTRAINT "family_identity_backfill_items_state_ck" CHECK ("auth"."family_identity_backfill_items"."state" in ('pending','preserved','already_canonical','needs_review')),
	CONSTRAINT "family_identity_backfill_items_reason_ck" CHECK ("auth"."family_identity_backfill_items"."reason" is null or "auth"."family_identity_backfill_items"."reason" in ('owner_unavailable','owner_changed','profile_missing','family_conflict')),
	CONSTRAINT "family_identity_backfill_items_result_ck" CHECK (("auth"."family_identity_backfill_items"."state" = 'pending' and "auth"."family_identity_backfill_items"."processed_at" is null and "auth"."family_identity_backfill_items"."reason" is null and "auth"."family_identity_backfill_items"."family_id" is null) or ("auth"."family_identity_backfill_items"."state" = 'needs_review' and "auth"."family_identity_backfill_items"."processed_at" is not null and "auth"."family_identity_backfill_items"."reason" is not null and "auth"."family_identity_backfill_items"."family_id" is null) or ("auth"."family_identity_backfill_items"."state" = 'preserved' and "auth"."family_identity_backfill_items"."processed_at" is not null and "auth"."family_identity_backfill_items"."reason" is null and "auth"."family_identity_backfill_items"."family_id" is not null) or ("auth"."family_identity_backfill_items"."state" = 'already_canonical' and "auth"."family_identity_backfill_items"."processed_at" is not null and "auth"."family_identity_backfill_items"."reason" is null))
);
--> statement-breakpoint
CREATE TABLE "auth"."family_identity_backfill_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_hash" text NOT NULL,
	"policy_version" text NOT NULL,
	"state" text NOT NULL,
	"cohort_sha256" text NOT NULL,
	"cohort_count" integer NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "family_identity_backfill_runs_count_ck" CHECK ("auth"."family_identity_backfill_runs"."cohort_count" >= 0),
	CONSTRAINT "family_identity_backfill_runs_state_ck" CHECK ("auth"."family_identity_backfill_runs"."state" in ('running','completed','needs_review')),
	CONSTRAINT "family_identity_backfill_runs_hash_ck" CHECK ("auth"."family_identity_backfill_runs"."request_hash" ~ '^[0-9a-f]{64}$' and "auth"."family_identity_backfill_runs"."cohort_sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "family_identity_backfill_runs_finish_ck" CHECK (("auth"."family_identity_backfill_runs"."state" = 'running' and "auth"."family_identity_backfill_runs"."finished_at" is null) or ("auth"."family_identity_backfill_runs"."state" <> 'running' and "auth"."family_identity_backfill_runs"."finished_at" is not null and "auth"."family_identity_backfill_runs"."finished_at" >= "auth"."family_identity_backfill_runs"."captured_at"))
);
--> statement-breakpoint
ALTER TABLE "auth"."family_identity_backfill_items" ADD CONSTRAINT "family_identity_backfill_run_fk" FOREIGN KEY ("run_id") REFERENCES "auth"."family_identity_backfill_runs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_identity_backfill_items_pending_idx" ON "auth"."family_identity_backfill_items" USING btree ("run_id","state","profile_id");