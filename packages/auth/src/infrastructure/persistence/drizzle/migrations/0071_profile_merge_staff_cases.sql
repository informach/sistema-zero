CREATE TABLE "auth"."profile_merge_staff_cases" (
	"id" uuid PRIMARY KEY NOT NULL,
	"policy" text DEFAULT 'profile_merge_staff_revert_v1' NOT NULL,
	"run_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"operator_user_id" uuid NOT NULL,
	"operator_session_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"state" text NOT NULL,
	"reason" text NOT NULL,
	"note" text NOT NULL,
	"nonce" uuid NOT NULL,
	"scope_hash" text NOT NULL,
	"inspection_hash" text NOT NULL,
	"reviewed" jsonb NOT NULL,
	"prepared_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "profile_merge_staff_cases_policy_ck" CHECK ("auth"."profile_merge_staff_cases"."policy" = 'profile_merge_staff_revert_v1'),
	CONSTRAINT "profile_merge_staff_cases_reason_ck" CHECK ("auth"."profile_merge_staff_cases"."reason" in ('dispute','recovery')),
	CONSTRAINT "profile_merge_staff_cases_note_ck" CHECK (char_length(btrim("auth"."profile_merge_staff_cases"."note")) between 10 and 2000),
	CONSTRAINT "profile_merge_staff_cases_hashes_ck" CHECK ("auth"."profile_merge_staff_cases"."request_hash" ~ '^[a-f0-9]{64}$' and "auth"."profile_merge_staff_cases"."scope_hash" ~ '^[a-f0-9]{64}$' and "auth"."profile_merge_staff_cases"."inspection_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "profile_merge_staff_cases_reviewed_ck" CHECK (jsonb_typeof("auth"."profile_merge_staff_cases"."reviewed") = 'object' and pg_column_size("auth"."profile_merge_staff_cases"."reviewed") <= 65536),
	CONSTRAINT "profile_merge_staff_cases_window_ck" CHECK ("auth"."profile_merge_staff_cases"."expires_at" > "auth"."profile_merge_staff_cases"."prepared_at" and "auth"."profile_merge_staff_cases"."expires_at" <= "auth"."profile_merge_staff_cases"."prepared_at" + interval '15 minutes'),
	CONSTRAINT "profile_merge_staff_cases_state_ck" CHECK (("auth"."profile_merge_staff_cases"."state" = 'prepared' and "auth"."profile_merge_staff_cases"."confirmed_at" is null) or ("auth"."profile_merge_staff_cases"."state" = 'confirmed' and "auth"."profile_merge_staff_cases"."confirmed_at" is not null and "auth"."profile_merge_staff_cases"."confirmed_at" >= "auth"."profile_merge_staff_cases"."prepared_at" and "auth"."profile_merge_staff_cases"."confirmed_at" < "auth"."profile_merge_staff_cases"."expires_at"))
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_staff_cases" ADD CONSTRAINT "profile_merge_staff_cases_run_id_profile_merge_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "auth"."profile_merge_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_staff_cases_request_uq" ON "auth"."profile_merge_staff_cases" USING btree ("operator_user_id","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_staff_cases_nonce_uq" ON "auth"."profile_merge_staff_cases" USING btree ("nonce");--> statement-breakpoint
CREATE INDEX "profile_merge_staff_cases_run_idx" ON "auth"."profile_merge_staff_cases" USING btree ("run_id","prepared_at","id");