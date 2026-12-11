CREATE TABLE "auth"."guardian_review_cases" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"target_user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"operation" text NOT NULL,
	"origin" text NOT NULL,
	"opened_by_user_id" uuid NOT NULL,
	"opened_by_session_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"subject_hash" text NOT NULL,
	"target_guardian_version" integer,
	"target_authority_ref" uuid,
	"proposed_permissions" text[] NOT NULL,
	"state" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"reviewed_by_user_id" uuid,
	"reviewed_by_session_id" uuid,
	"reviewed_at" timestamp with time zone,
	"inspection_hash" text,
	"review_decision" text,
	"review_request_id" uuid,
	"review_hash" text,
	"accepted_by_user_id" uuid,
	"accepted_by_session_id" uuid,
	"accepted_at" timestamp with time zone,
	"acceptance_request_id" uuid,
	"acceptance_hash" text,
	"result_authority_ref" uuid,
	"result_guardian_version" integer,
	"effects" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "guardian_review_cases_operation_ck" CHECK ("auth"."guardian_review_cases"."operation" in ('end_guardianship','invalidate_authority','recognize_guardianship')),
	CONSTRAINT "guardian_review_cases_reason_ck" CHECK ("auth"."guardian_review_cases"."reason" in ('dispute','recovery')),
	CONSTRAINT "guardian_review_cases_origin_ck" CHECK (
      ("auth"."guardian_review_cases"."origin"='staff' and "auth"."guardian_review_cases"."opened_by_user_id"<>"auth"."guardian_review_cases"."target_user_id")
      or ("auth"."guardian_review_cases"."origin"='guardian_dispute' and "auth"."guardian_review_cases"."reason"='dispute' and "auth"."guardian_review_cases"."operation"<>'recognize_guardianship' and "auth"."guardian_review_cases"."opened_by_user_id"<>"auth"."guardian_review_cases"."target_user_id")
      or ("auth"."guardian_review_cases"."origin"='self_recovery' and "auth"."guardian_review_cases"."reason"='recovery' and "auth"."guardian_review_cases"."operation"='recognize_guardianship' and "auth"."guardian_review_cases"."opened_by_user_id"="auth"."guardian_review_cases"."target_user_id" and "auth"."guardian_review_cases"."target_guardian_version" is not null)
    ),
	CONSTRAINT "guardian_review_cases_state_ck" CHECK ("auth"."guardian_review_cases"."state" in ('pending_review','awaiting_acceptance','approved','declined')),
	CONSTRAINT "guardian_review_cases_versions_ck" CHECK ("auth"."guardian_review_cases"."version">0 and
      ("auth"."guardian_review_cases"."target_guardian_version" is null or "auth"."guardian_review_cases"."target_guardian_version">0) and
      ("auth"."guardian_review_cases"."target_guardian_version" is null) = ("auth"."guardian_review_cases"."target_authority_ref" is null) and
      ("auth"."guardian_review_cases"."operation"='recognize_guardianship' or "auth"."guardian_review_cases"."target_guardian_version" is not null) and
      ("auth"."guardian_review_cases"."result_guardian_version" is null or "auth"."guardian_review_cases"."result_guardian_version"::bigint=coalesce("auth"."guardian_review_cases"."target_guardian_version"::bigint,0)+1)),
	CONSTRAINT "guardian_review_cases_permissions_ck" CHECK (
      cardinality("auth"."guardian_review_cases"."proposed_permissions") between 0 and 4 and "auth"."guardian_review_cases"."proposed_permissions"<@ ARRAY['read_progress','communicate','organize_activities','manage_consents']::text[] and
      (("auth"."guardian_review_cases"."operation"='recognize_guardianship' and cardinality("auth"."guardian_review_cases"."proposed_permissions")>0)
        or ("auth"."guardian_review_cases"."operation"<>'recognize_guardianship' and cardinality("auth"."guardian_review_cases"."proposed_permissions")=0))),
	CONSTRAINT "guardian_review_cases_hashes_ck" CHECK (
      "auth"."guardian_review_cases"."request_hash" ~ '^[0-9a-f]{64}$' and "auth"."guardian_review_cases"."subject_hash" ~ '^[0-9a-f]{64}$' and
      ("auth"."guardian_review_cases"."inspection_hash" is null or "auth"."guardian_review_cases"."inspection_hash" ~ '^[0-9a-f]{64}$') and
      ("auth"."guardian_review_cases"."review_hash" is null or "auth"."guardian_review_cases"."review_hash" ~ '^[0-9a-f]{64}$') and
      ("auth"."guardian_review_cases"."acceptance_hash" is null or "auth"."guardian_review_cases"."acceptance_hash" ~ '^[0-9a-f]{64}$')),
	CONSTRAINT "guardian_review_cases_dates_ck" CHECK ("auth"."guardian_review_cases"."expires_at">"auth"."guardian_review_cases"."created_at" and "auth"."guardian_review_cases"."expires_at"<="auth"."guardian_review_cases"."created_at"+interval '7 days' and
      ("auth"."guardian_review_cases"."reviewed_at" is null or ("auth"."guardian_review_cases"."reviewed_at">="auth"."guardian_review_cases"."created_at" and "auth"."guardian_review_cases"."reviewed_at"<"auth"."guardian_review_cases"."expires_at")) and
      ("auth"."guardian_review_cases"."completed_at" is null or ("auth"."guardian_review_cases"."completed_at">="auth"."guardian_review_cases"."reviewed_at" and "auth"."guardian_review_cases"."completed_at"<"auth"."guardian_review_cases"."expires_at"))),
	CONSTRAINT "guardian_review_cases_review_ck" CHECK (
      ("auth"."guardian_review_cases"."state"='pending_review' and "auth"."guardian_review_cases"."reviewed_by_user_id" is null and "auth"."guardian_review_cases"."reviewed_by_session_id" is null and "auth"."guardian_review_cases"."reviewed_at" is null and "auth"."guardian_review_cases"."inspection_hash" is null and "auth"."guardian_review_cases"."review_decision" is null and "auth"."guardian_review_cases"."review_request_id" is null and "auth"."guardian_review_cases"."review_hash" is null)
      or ("auth"."guardian_review_cases"."state"<>'pending_review' and "auth"."guardian_review_cases"."reviewed_by_user_id" is not null and "auth"."guardian_review_cases"."reviewed_by_user_id"<>"auth"."guardian_review_cases"."target_user_id" and "auth"."guardian_review_cases"."reviewed_by_session_id" is not null and "auth"."guardian_review_cases"."reviewed_at" is not null and "auth"."guardian_review_cases"."inspection_hash" is not null and "auth"."guardian_review_cases"."review_decision" is not null and "auth"."guardian_review_cases"."review_request_id" is not null and "auth"."guardian_review_cases"."review_hash" is not null and
        (("auth"."guardian_review_cases"."state"='declined' and "auth"."guardian_review_cases"."review_decision"='decline') or ("auth"."guardian_review_cases"."state"<>'declined' and "auth"."guardian_review_cases"."review_decision"='approve')))),
	CONSTRAINT "guardian_review_cases_acceptance_ck" CHECK (
      ("auth"."guardian_review_cases"."operation"='recognize_guardianship' and "auth"."guardian_review_cases"."state"='approved' and "auth"."guardian_review_cases"."accepted_by_user_id"="auth"."guardian_review_cases"."target_user_id" and "auth"."guardian_review_cases"."accepted_by_user_id" is not null and "auth"."guardian_review_cases"."accepted_by_session_id" is not null and "auth"."guardian_review_cases"."accepted_at" is not null and "auth"."guardian_review_cases"."accepted_at">="auth"."guardian_review_cases"."reviewed_at" and "auth"."guardian_review_cases"."accepted_at"="auth"."guardian_review_cases"."completed_at" and "auth"."guardian_review_cases"."acceptance_request_id" is not null and "auth"."guardian_review_cases"."acceptance_hash" is not null)
      or (("auth"."guardian_review_cases"."operation"<>'recognize_guardianship' or "auth"."guardian_review_cases"."state"<>'approved') and "auth"."guardian_review_cases"."accepted_by_user_id" is null and "auth"."guardian_review_cases"."accepted_by_session_id" is null and "auth"."guardian_review_cases"."accepted_at" is null and "auth"."guardian_review_cases"."acceptance_request_id" is null and "auth"."guardian_review_cases"."acceptance_hash" is null)),
	CONSTRAINT "guardian_review_cases_result_ck" CHECK (
      ("auth"."guardian_review_cases"."state"='approved' and "auth"."guardian_review_cases"."completed_at" is not null and "auth"."guardian_review_cases"."result_guardian_version" is not null and "auth"."guardian_review_cases"."result_authority_ref" is not null and
        (("auth"."guardian_review_cases"."operation"='recognize_guardianship' and "auth"."guardian_review_cases"."result_authority_ref" is distinct from "auth"."guardian_review_cases"."target_authority_ref")
          or ("auth"."guardian_review_cases"."operation"<>'recognize_guardianship' and "auth"."guardian_review_cases"."result_authority_ref"="auth"."guardian_review_cases"."target_authority_ref" and "auth"."guardian_review_cases"."completed_at"="auth"."guardian_review_cases"."reviewed_at")))
      or ("auth"."guardian_review_cases"."state"='declined' and "auth"."guardian_review_cases"."completed_at"="auth"."guardian_review_cases"."reviewed_at" and "auth"."guardian_review_cases"."completed_at" is not null and "auth"."guardian_review_cases"."result_guardian_version" is null and "auth"."guardian_review_cases"."result_authority_ref" is null)
      or ("auth"."guardian_review_cases"."state" in ('pending_review','awaiting_acceptance') and "auth"."guardian_review_cases"."completed_at" is null and "auth"."guardian_review_cases"."result_guardian_version" is null and "auth"."guardian_review_cases"."result_authority_ref" is null and ("auth"."guardian_review_cases"."state"<>'awaiting_acceptance' or "auth"."guardian_review_cases"."operation"='recognize_guardianship'))),
	CONSTRAINT "guardian_review_cases_effects_ck" CHECK (jsonb_typeof("auth"."guardian_review_cases"."effects")='array' and jsonb_array_length("auth"."guardian_review_cases"."effects")<=100 and ("auth"."guardian_review_cases"."state"='approved' or "auth"."guardian_review_cases"."effects"='[]'::jsonb))
);
--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_target_proof_fk" FOREIGN KEY ("target_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_result_proof_fk" FOREIGN KEY ("result_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guardian_review_cases_queue_idx" ON "auth"."guardian_review_cases" USING btree ("state","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_profile_idx" ON "auth"."guardian_review_cases" USING btree ("profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_target_idx" ON "auth"."guardian_review_cases" USING btree ("target_user_id","profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_requester_idx" ON "auth"."guardian_review_cases" USING btree ("opened_by_user_id","profile_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_review_cases_review_nonce_uq" ON "auth"."guardian_review_cases" USING btree ("reviewed_by_user_id","review_request_id") WHERE "auth"."guardian_review_cases"."review_request_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_review_cases_accept_nonce_uq" ON "auth"."guardian_review_cases" USING btree ("accepted_by_user_id","acceptance_request_id") WHERE "auth"."guardian_review_cases"."acceptance_request_id" is not null;