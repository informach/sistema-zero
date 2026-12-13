CREATE TABLE "auth"."family_dependency_changes" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"profile_age_version" integer NOT NULL,
	"changed_at" timestamp with time zone NOT NULL,
	"claim_id" uuid,
	"lease_until" timestamp with time zone,
	CONSTRAINT "family_dependency_changes_age_version_ck" CHECK ("auth"."family_dependency_changes"."profile_age_version" > 0),
	CONSTRAINT "family_dependency_changes_changed_at_ck" CHECK (isfinite("auth"."family_dependency_changes"."changed_at")),
	CONSTRAINT "family_dependency_changes_lease_ck" CHECK (("auth"."family_dependency_changes"."claim_id" is null and "auth"."family_dependency_changes"."lease_until" is null) or ("auth"."family_dependency_changes"."claim_id" is not null and "auth"."family_dependency_changes"."lease_until" is not null and isfinite("auth"."family_dependency_changes"."lease_until")))
);
--> statement-breakpoint
CREATE TABLE "auth"."guardian_changes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"target_user_id" uuid NOT NULL,
	"requester_authority_ref" uuid NOT NULL,
	"target_authority_ref" uuid NOT NULL,
	"requester_guardian_version" integer NOT NULL,
	"target_guardian_version" integer NOT NULL,
	"requested_by_session_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"responded_by_user_id" uuid,
	"responded_by_session_id" uuid,
	"response_request_id" uuid,
	"response_hash" text,
	"result_guardian_version" integer,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "guardian_changes_kind_ck" CHECK ("auth"."guardian_changes"."kind" in ('removal','self_leave')),
	CONSTRAINT "guardian_changes_state_ck" CHECK ("auth"."guardian_changes"."state" in ('pending','approved','declined','withdrawn')),
	CONSTRAINT "guardian_changes_versions_ck" CHECK ("auth"."guardian_changes"."version">0 and "auth"."guardian_changes"."requester_guardian_version">0 and "auth"."guardian_changes"."target_guardian_version">0 and ("auth"."guardian_changes"."result_guardian_version" is null or "auth"."guardian_changes"."result_guardian_version"="auth"."guardian_changes"."target_guardian_version"+1)),
	CONSTRAINT "guardian_changes_hashes_ck" CHECK ("auth"."guardian_changes"."request_hash" ~ '^[0-9a-f]{64}$' and ("auth"."guardian_changes"."response_hash" is null or "auth"."guardian_changes"."response_hash" ~ '^[0-9a-f]{64}$')),
	CONSTRAINT "guardian_changes_kind_parties_ck" CHECK ((
      ("auth"."guardian_changes"."kind"='removal' and "auth"."guardian_changes"."requested_by_user_id"<>"auth"."guardian_changes"."target_user_id" and "auth"."guardian_changes"."expires_at" is not null and "auth"."guardian_changes"."expires_at">"auth"."guardian_changes"."created_at")
      or ("auth"."guardian_changes"."kind"='self_leave' and "auth"."guardian_changes"."requested_by_user_id"="auth"."guardian_changes"."target_user_id" and "auth"."guardian_changes"."state"='approved' and "auth"."guardian_changes"."expires_at" is null
        and "auth"."guardian_changes"."requester_authority_ref"="auth"."guardian_changes"."target_authority_ref" and "auth"."guardian_changes"."requester_guardian_version"="auth"."guardian_changes"."target_guardian_version")
    )),
	CONSTRAINT "guardian_changes_response_ck" CHECK ((
      ("auth"."guardian_changes"."state"='pending' and "auth"."guardian_changes"."completed_at" is null and "auth"."guardian_changes"."responded_by_user_id" is null and "auth"."guardian_changes"."responded_by_session_id" is null and "auth"."guardian_changes"."response_request_id" is null and "auth"."guardian_changes"."response_hash" is null and "auth"."guardian_changes"."result_guardian_version" is null)
      or ("auth"."guardian_changes"."state"<>'pending' and "auth"."guardian_changes"."completed_at" is not null and "auth"."guardian_changes"."completed_at">="auth"."guardian_changes"."created_at"
        and "auth"."guardian_changes"."responded_by_user_id" is not null and "auth"."guardian_changes"."responded_by_session_id" is not null and "auth"."guardian_changes"."response_request_id" is not null and "auth"."guardian_changes"."response_hash" is not null
        and (("auth"."guardian_changes"."state"='approved' and "auth"."guardian_changes"."result_guardian_version" is not null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."target_user_id")
          or ("auth"."guardian_changes"."state"='declined' and "auth"."guardian_changes"."result_guardian_version" is null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."target_user_id")
          or ("auth"."guardian_changes"."state"='withdrawn' and "auth"."guardian_changes"."result_guardian_version" is null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."requested_by_user_id")))
    ))
);
--> statement-breakpoint
CREATE TABLE "auth"."guardian_review_cases" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"profile_label" text NOT NULL,
	"target_user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"operation" text NOT NULL,
	"origin" text NOT NULL,
	"opened_by_user_id" uuid NOT NULL,
	"opened_by_session_id" uuid NOT NULL,
	"requester_authority_ref" uuid,
	"requester_guardian_version" integer,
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
	CONSTRAINT "guardian_review_cases_label_ck" CHECK (char_length(btrim("auth"."guardian_review_cases"."profile_label")) between 1 and 240),
	CONSTRAINT "guardian_review_cases_requester_ck" CHECK (
      ("auth"."guardian_review_cases"."origin"='staff' and "auth"."guardian_review_cases"."requester_authority_ref" is null and "auth"."guardian_review_cases"."requester_guardian_version" is null)
      or ("auth"."guardian_review_cases"."origin"<>'staff' and "auth"."guardian_review_cases"."requester_authority_ref" is not null and "auth"."guardian_review_cases"."requester_guardian_version" is not null and "auth"."guardian_review_cases"."requester_guardian_version">0)),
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
CREATE TABLE "auth"."profile_adult_delegations" (
	"profile_id" uuid NOT NULL,
	"guardian_user_id" uuid NOT NULL,
	"permissions" text[] NOT NULL,
	"version" integer NOT NULL,
	"granted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_adult_delegations_profile_id_guardian_user_id_pk" PRIMARY KEY("profile_id","guardian_user_id"),
	CONSTRAINT "profile_adult_delegation_version_ck" CHECK ("auth"."profile_adult_delegations"."version" >= 1),
	CONSTRAINT "profile_adult_delegation_permissions_ck" CHECK ("auth"."profile_adult_delegations"."permissions" <@ array['read_progress','communicate','organize_activities']::text[]),
	CONSTRAINT "profile_adult_delegation_state_ck" CHECK (
      (cardinality("auth"."profile_adult_delegations"."permissions") = 0 and "auth"."profile_adult_delegations"."revoked_at" is not null)
      or (cardinality("auth"."profile_adult_delegations"."permissions") > 0 and "auth"."profile_adult_delegations"."granted_at" is not null
        and "auth"."profile_adult_delegations"."revoked_at" is null and "auth"."profile_adult_delegations"."expires_at" > "auth"."profile_adult_delegations"."granted_at")
    )
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_adult_owners" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"contact_proof_id" uuid NOT NULL,
	"policy_version" text NOT NULL,
	"acknowledgement_sha256" text NOT NULL,
	"confirmed_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "profile_adult_owner_version_ck" CHECK ("auth"."profile_adult_owners"."version" >= 1),
	CONSTRAINT "profile_adult_owner_acknowledgement_ck" CHECK ("auth"."profile_adult_owners"."acknowledgement_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_continuity_invitations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"confirmer_user_id" uuid,
	"confirmer_guardian_version" integer NOT NULL,
	"profile_age_version" integer NOT NULL,
	"recipient_email" text,
	"request_hash" text NOT NULL,
	"token_hash" text NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "profile_continuity_invitation_versions_ck" CHECK ("auth"."profile_continuity_invitations"."confirmer_guardian_version" >= 1 and "auth"."profile_continuity_invitations"."profile_age_version" >= 1),
	CONSTRAINT "profile_continuity_invitation_hashes_ck" CHECK ("auth"."profile_continuity_invitations"."token_hash" ~ '^[a-f0-9]{64}$' and "auth"."profile_continuity_invitations"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "profile_continuity_invitation_window_ck" CHECK ("auth"."profile_continuity_invitations"."expires_at" > "auth"."profile_continuity_invitations"."created_at"),
	CONSTRAINT "profile_continuity_invitation_state_ck" CHECK (
      ("auth"."profile_continuity_invitations"."state" = 'pending' and "auth"."profile_continuity_invitations"."recipient_email" is not null and "auth"."profile_continuity_invitations"."completed_at" is null)
      or ("auth"."profile_continuity_invitations"."state" = 'completed' and "auth"."profile_continuity_invitations"."recipient_email" is null and "auth"."profile_continuity_invitations"."completed_at" is not null)
      or ("auth"."profile_continuity_invitations"."state" in ('withdrawn','expired') and "auth"."profile_continuity_invitations"."completed_at" is null)
    )
);
--> statement-breakpoint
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
ALTER TABLE "auth"."consent_policies" DROP CONSTRAINT "consent_policies_revision_uq";--> statement-breakpoint
ALTER TABLE "auth"."learner_removal_operations" DROP CONSTRAINT "learner_removal_operations_state_ck";--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" DROP CONSTRAINT "profile_consent_decisions_version_ck";--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" DROP CONSTRAINT "profile_consent_decisions_policy_snapshot_fk";
--> statement-breakpoint
DROP INDEX "auth"."consent_policies_current_uq";--> statement-breakpoint
DROP INDEX "auth"."learner_removal_operations_live_uq";--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ALTER COLUMN "guardian_authorization_version" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ALTER COLUMN "authority_decision_ref" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD COLUMN "author_kind" text DEFAULT 'guardian' NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD COLUMN "publication_slot" text GENERATED ALWAYS AS (case when state = 'published' then 'current' else null end) STORED;--> statement-breakpoint
ALTER TABLE "auth"."learner_removal_operations" ADD COLUMN "parental_consent" jsonb;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD COLUMN "author_kind" text DEFAULT 'guardian' NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD COLUMN "owner_authorization_version" integer;--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_runs" ADD COLUMN "pending_consent" jsonb;--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_requester_proof_fk" FOREIGN KEY ("requester_authority_ref","profile_id","requested_by_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_target_proof_fk" FOREIGN KEY ("target_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_requester_proof_fk" FOREIGN KEY ("requester_authority_ref","profile_id","opened_by_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_target_proof_fk" FOREIGN KEY ("target_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_review_cases" ADD CONSTRAINT "guardian_review_cases_result_proof_fk" FOREIGN KEY ("result_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_delegations" ADD CONSTRAINT "profile_adult_delegations_profile_id_profile_adult_owners_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profile_adult_owners"("profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_delegations" ADD CONSTRAINT "profile_adult_delegations_guardian_user_id_users_id_fk" FOREIGN KEY ("guardian_user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_invitation_id_profile_continuity_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "auth"."profile_continuity_invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_continuity_invitations" ADD CONSTRAINT "profile_continuity_invitations_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_continuity_invitations" ADD CONSTRAINT "profile_continuity_invitations_confirmer_user_id_users_id_fk" FOREIGN KEY ("confirmer_user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_staff_cases" ADD CONSTRAINT "profile_merge_staff_cases_run_id_profile_merge_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "auth"."profile_merge_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_dependency_changes_pending_idx" ON "auth"."family_dependency_changes" USING btree ("lease_until","changed_at","profile_id");--> statement-breakpoint
CREATE INDEX "guardian_changes_profile_idx" ON "auth"."guardian_changes" USING btree ("profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_changes_pending_idx" ON "auth"."guardian_changes" USING btree ("profile_id","target_user_id","expires_at") WHERE "auth"."guardian_changes"."state"='pending';--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_changes_response_uq" ON "auth"."guardian_changes" USING btree ("responded_by_user_id","response_request_id") WHERE "auth"."guardian_changes"."response_request_id" is not null;--> statement-breakpoint
CREATE INDEX "guardian_review_cases_queue_idx" ON "auth"."guardian_review_cases" USING btree ("state","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_profile_idx" ON "auth"."guardian_review_cases" USING btree ("profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_target_idx" ON "auth"."guardian_review_cases" USING btree ("target_user_id","profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_review_cases_requester_idx" ON "auth"."guardian_review_cases" USING btree ("opened_by_user_id","profile_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_review_cases_review_nonce_uq" ON "auth"."guardian_review_cases" USING btree ("reviewed_by_user_id","review_request_id") WHERE "auth"."guardian_review_cases"."review_request_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_review_cases_accept_nonce_uq" ON "auth"."guardian_review_cases" USING btree ("accepted_by_user_id","acceptance_request_id") WHERE "auth"."guardian_review_cases"."acceptance_request_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_user_uq" ON "auth"."profile_adult_owners" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_invitation_uq" ON "auth"."profile_adult_owners" USING btree ("invitation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_contact_proof_uq" ON "auth"."profile_adult_owners" USING btree ("contact_proof_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_continuity_invitation_token_uq" ON "auth"."profile_continuity_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_continuity_invitation_pending_uq" ON "auth"."profile_continuity_invitations" USING btree ("profile_id") WHERE "auth"."profile_continuity_invitations"."state" = 'pending';--> statement-breakpoint
CREATE INDEX "profile_continuity_invitation_confirmer_idx" ON "auth"."profile_continuity_invitations" USING btree ("confirmer_user_id","profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_staff_cases_request_uq" ON "auth"."profile_merge_staff_cases" USING btree ("operator_user_id","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_merge_staff_cases_nonce_uq" ON "auth"."profile_merge_staff_cases" USING btree ("nonce");--> statement-breakpoint
CREATE INDEX "profile_merge_staff_cases_run_idx" ON "auth"."profile_merge_staff_cases" USING btree ("run_id","prepared_at","id");--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_policy_snapshot_fk" FOREIGN KEY ("policy_id","purpose","policy_version","text_version","text_sha256","author_kind") REFERENCES "auth"."consent_policies"("id","purpose","policy_version","text_version","text_sha256","author_kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD CONSTRAINT "consent_policies_author_snapshot_uq" UNIQUE("id","purpose","policy_version","text_version","text_sha256","author_kind");--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD CONSTRAINT "consent_policies_current_author_uq" UNIQUE("purpose","context_kind","author_kind","publication_slot");--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD CONSTRAINT "consent_policies_revision_uq" UNIQUE("purpose","context_kind","author_kind","policy_version");--> statement-breakpoint
ALTER TABLE "auth"."consent_policies" ADD CONSTRAINT "consent_policies_author_ck" CHECK ("auth"."consent_policies"."author_kind" in ('guardian','adult_learner'));--> statement-breakpoint
ALTER TABLE "auth"."learner_removal_operations" ADD CONSTRAINT "learner_removal_operations_parental_consent_ck" CHECK (("auth"."learner_removal_operations"."state"<>'awaiting_consents' or "auth"."learner_removal_operations"."parental_consent" is not null) and ("auth"."learner_removal_operations"."parental_consent" is null or ("auth"."learner_removal_operations"."confirmation_record"->'author' is null and jsonb_typeof("auth"."learner_removal_operations"."parental_consent")='array' and jsonb_array_length("auth"."learner_removal_operations"."parental_consent") between 1 and 100)));--> statement-breakpoint
ALTER TABLE "auth"."learner_removal_operations" ADD CONSTRAINT "learner_removal_operations_state_ck" CHECK ("auth"."learner_removal_operations"."state" in ('awaiting_consents','scheduled','cancelled','erasing','review','finalized'));--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_version_ck" CHECK ("auth"."profile_consent_decisions"."sequence" > 0 and (("auth"."profile_consent_decisions"."author_kind" = 'guardian' and "auth"."profile_consent_decisions"."guardian_authorization_version" is not null and "auth"."profile_consent_decisions"."guardian_authorization_version" > 0 and "auth"."profile_consent_decisions"."authority_decision_ref" is not null and "auth"."profile_consent_decisions"."owner_authorization_version" is null) or ("auth"."profile_consent_decisions"."author_kind" = 'adult_learner' and "auth"."profile_consent_decisions"."owner_authorization_version" is not null and "auth"."profile_consent_decisions"."owner_authorization_version" > 0 and "auth"."profile_consent_decisions"."guardian_authorization_version" is null and "auth"."profile_consent_decisions"."authority_decision_ref" is null and "auth"."profile_consent_decisions"."support_actor_user_id" is null)));--> statement-breakpoint
ALTER TABLE "auth"."profile_merge_runs" ADD CONSTRAINT "profile_merge_runs_pending_consent_ck" CHECK ("auth"."profile_merge_runs"."pending_consent" is null or ("auth"."profile_merge_runs"."state" in ('preview','expired','unavailable') and "auth"."profile_merge_runs"."consent_record" is null and jsonb_typeof("auth"."profile_merge_runs"."pending_consent")='object'));