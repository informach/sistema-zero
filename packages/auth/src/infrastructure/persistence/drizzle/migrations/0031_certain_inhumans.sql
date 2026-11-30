CREATE TABLE "auth"."family_accounts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"state" text NOT NULL,
	"principal_user_id" uuid,
	"legacy_owner_user_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "family_accounts_version_ck" CHECK ("auth"."family_accounts"."version" > 0),
	CONSTRAINT "family_accounts_state_ck" CHECK ("auth"."family_accounts"."state" in ('active','recovery_pending','closed')),
	CONSTRAINT "family_accounts_principal_ck" CHECK ("auth"."family_accounts"."state" <> 'active' or "auth"."family_accounts"."principal_user_id" is not null),
	CONSTRAINT "family_accounts_dates_ck" CHECK ("auth"."family_accounts"."updated_at" >= "auth"."family_accounts"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."family_members" (
	"family_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"permissions" text[] NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "family_members_family_id_user_id_pk" PRIMARY KEY("family_id","user_id"),
	CONSTRAINT "family_members_version_ck" CHECK ("auth"."family_members"."version" > 0),
	CONSTRAINT "family_members_dates_ck" CHECK ("auth"."family_members"."ends_at" is null or "auth"."family_members"."ends_at" >= "auth"."family_members"."starts_at"),
	CONSTRAINT "family_members_permissions_ck" CHECK (cardinality("auth"."family_members"."permissions") between 1 and 2 and "auth"."family_members"."permissions" <@ ARRAY['manage_family','manage_billing']::text[])
);
--> statement-breakpoint
CREATE TABLE "auth"."guardian_authorities" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"method" text NOT NULL,
	"purpose" text NOT NULL,
	"state" text NOT NULL,
	"policy_version" text NOT NULL,
	"evidence_ref" uuid NOT NULL,
	"parent_authority_id" uuid,
	"verified_by" uuid,
	"assessed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "guardian_authorities_identity_uq" UNIQUE("id","profile_id","user_id"),
	CONSTRAINT "guardian_authorities_profile_uq" UNIQUE("id","profile_id"),
	CONSTRAINT "guardian_authorities_not_self_ck" CHECK ("auth"."guardian_authorities"."parent_authority_id" is null or "auth"."guardian_authorities"."parent_authority_id" <> "auth"."guardian_authorities"."id"),
	CONSTRAINT "guardian_authorities_method_ck" CHECK ("auth"."guardian_authorities"."method" in ('legacy_owner_record','manual_review','invitation_chain')),
	CONSTRAINT "guardian_authorities_state_ck" CHECK ("auth"."guardian_authorities"."state" in ('confirmed','inconclusive','revoked')),
	CONSTRAINT "guardian_authorities_version_ck" CHECK ("auth"."guardian_authorities"."version" > 0),
	CONSTRAINT "guardian_authorities_manual_actor_ck" CHECK ("auth"."guardian_authorities"."method" <> 'manual_review' or "auth"."guardian_authorities"."verified_by" is not null),
	CONSTRAINT "guardian_authorities_chain_ck" CHECK ("auth"."guardian_authorities"."method" <> 'invitation_chain' or "auth"."guardian_authorities"."parent_authority_id" is not null),
	CONSTRAINT "guardian_authorities_dates_ck" CHECK ("auth"."guardian_authorities"."expires_at" is null or "auth"."guardian_authorities"."expires_at" > "auth"."guardian_authorities"."assessed_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."guardian_invitations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"issued_by" uuid NOT NULL,
	"recipient_email" text NOT NULL,
	"recipient_user_id" uuid,
	"recipient_guardian_version" integer DEFAULT 0 NOT NULL,
	"permissions" text[] NOT NULL,
	"issuer_authority_ref" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"generation" integer DEFAULT 1 NOT NULL,
	"state" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_by" uuid,
	"accepted_at" timestamp with time zone,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "guardian_invitations_hash_ck" CHECK ("auth"."guardian_invitations"."token_hash" ~ '^[0-9a-f]{64}$' and "auth"."guardian_invitations"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "guardian_invitations_version_ck" CHECK ("auth"."guardian_invitations"."version" > 0 and "auth"."guardian_invitations"."generation" > 0),
	CONSTRAINT "guardian_invitations_recipient_version_ck" CHECK ("auth"."guardian_invitations"."recipient_guardian_version" >= 0 and ("auth"."guardian_invitations"."recipient_guardian_version" = 0 or "auth"."guardian_invitations"."recipient_user_id" is not null)),
	CONSTRAINT "guardian_invitations_state_ck" CHECK ("auth"."guardian_invitations"."state" in ('pending','accepted','withdrawn','expired')),
	CONSTRAINT "guardian_invitations_recipient_ck" CHECK ("auth"."guardian_invitations"."recipient_email" = lower(btrim("auth"."guardian_invitations"."recipient_email")) and char_length("auth"."guardian_invitations"."recipient_email") between 3 and 254),
	CONSTRAINT "guardian_invitations_accepted_ck" CHECK (("auth"."guardian_invitations"."state" = 'accepted' and "auth"."guardian_invitations"."accepted_by" is not null and "auth"."guardian_invitations"."accepted_at" is not null) or ("auth"."guardian_invitations"."state" <> 'accepted' and "auth"."guardian_invitations"."accepted_by" is null and "auth"."guardian_invitations"."accepted_at" is null)),
	CONSTRAINT "guardian_invitations_dates_ck" CHECK ("auth"."guardian_invitations"."expires_at" > "auth"."guardian_invitations"."created_at"),
	CONSTRAINT "guardian_invitations_permissions_ck" CHECK (cardinality("auth"."guardian_invitations"."permissions") between 1 and 4 and "auth"."guardian_invitations"."permissions" <@ ARRAY['read_progress','communicate','organize_activities','manage_consents']::text[])
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_consent_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"context_key" text NOT NULL,
	"user_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"sequence" integer NOT NULL,
	"guardian_authorization_version" integer NOT NULL,
	"authority_decision_ref" uuid NOT NULL,
	"policy_version" text NOT NULL,
	"text_version" text NOT NULL,
	"text_sha256" text NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"replaces_decision_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	CONSTRAINT "profile_consent_decisions_origin_uq" UNIQUE("id","profile_id","user_id","purpose","context_key"),
	CONSTRAINT "profile_consent_decisions_withdraw_ck" CHECK ("auth"."profile_consent_decisions"."decision" <> 'withdraw' or ("auth"."profile_consent_decisions"."replaces_decision_id" is not null and "auth"."profile_consent_decisions"."replaces_decision_id" <> "auth"."profile_consent_decisions"."id")),
	CONSTRAINT "profile_consent_decisions_kind_ck" CHECK ("auth"."profile_consent_decisions"."decision" in ('allow','deny','withdraw')),
	CONSTRAINT "profile_consent_decisions_version_ck" CHECK ("auth"."profile_consent_decisions"."sequence" > 0 and "auth"."profile_consent_decisions"."guardian_authorization_version" > 0),
	CONSTRAINT "profile_consent_decisions_hash_ck" CHECK ("auth"."profile_consent_decisions"."text_sha256" ~ '^[0-9a-f]{64}$' and "auth"."profile_consent_decisions"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "profile_consent_decisions_scope_ck" CHECK (char_length("auth"."profile_consent_decisions"."purpose") between 1 and 100 and char_length("auth"."profile_consent_decisions"."context_key") between 1 and 200),
	CONSTRAINT "profile_consent_decisions_dates_ck" CHECK ("auth"."profile_consent_decisions"."expires_at" is null or "auth"."profile_consent_decisions"."expires_at" > "auth"."profile_consent_decisions"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_guardians" (
	"profile_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"state" text NOT NULL,
	"permissions" text[] NOT NULL,
	"authority_decision_ref" uuid NOT NULL,
	"activation_basis" text NOT NULL,
	"accepted_at" timestamp with time zone,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"authorization_version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "profile_guardians_profile_id_user_id_pk" PRIMARY KEY("profile_id","user_id"),
	CONSTRAINT "profile_guardians_role_ck" CHECK ("auth"."profile_guardians"."role" in ('principal','companion')),
	CONSTRAINT "profile_guardians_state_ck" CHECK ("auth"."profile_guardians"."state" in ('pending','active','revoked')),
	CONSTRAINT "profile_guardians_version_ck" CHECK ("auth"."profile_guardians"."authorization_version" > 0),
	CONSTRAINT "profile_guardians_accepted_ck" CHECK ("auth"."profile_guardians"."state" <> 'active' or "auth"."profile_guardians"."activation_basis" <> 'accepted_invitation' or "auth"."profile_guardians"."accepted_at" is not null),
	CONSTRAINT "profile_guardians_basis_ck" CHECK ("auth"."profile_guardians"."activation_basis" in ('preserved_legacy_owner','accepted_invitation','verified_transfer')),
	CONSTRAINT "profile_guardians_revoked_ck" CHECK ("auth"."profile_guardians"."state" <> 'revoked' or "auth"."profile_guardians"."ends_at" is not null),
	CONSTRAINT "profile_guardians_dates_ck" CHECK ("auth"."profile_guardians"."state" = 'revoked' or "auth"."profile_guardians"."ends_at" is null or "auth"."profile_guardians"."ends_at" >= "auth"."profile_guardians"."starts_at"),
	CONSTRAINT "profile_guardians_permissions_ck" CHECK (cardinality("auth"."profile_guardians"."permissions") between 1 and 4 and "auth"."profile_guardians"."permissions" <@ ARRAY['read_progress','communicate','organize_activities','manage_consents']::text[])
);
--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "family_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "custody_kind" text;--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "custody_institution_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "custody_registration_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "recovery_case_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."family_accounts" ADD CONSTRAINT "family_accounts_principal_user_id_users_id_fk" FOREIGN KEY ("principal_user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."family_members" ADD CONSTRAINT "family_members_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD CONSTRAINT "guardian_authorities_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD CONSTRAINT "guardian_authorities_parent_fk" FOREIGN KEY ("parent_authority_id","profile_id") REFERENCES "auth"."guardian_authorities"("id","profile_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_invitations" ADD CONSTRAINT "guardian_invitations_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_invitations" ADD CONSTRAINT "guardian_invitations_authority_fk" FOREIGN KEY ("issuer_authority_ref","profile_id","issued_by") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_authority_fk" FOREIGN KEY ("authority_decision_ref","profile_id","user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_replaces_fk" FOREIGN KEY ("replaces_decision_id","profile_id","user_id","purpose","context_key") REFERENCES "auth"."profile_consent_decisions"("id","profile_id","user_id","purpose","context_key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" ADD CONSTRAINT "profile_guardians_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" ADD CONSTRAINT "profile_guardians_authority_fk" FOREIGN KEY ("authority_decision_ref","profile_id","user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "family_accounts_legacy_owner_uq" ON "auth"."family_accounts" USING btree ("legacy_owner_user_id");--> statement-breakpoint
CREATE INDEX "family_accounts_principal_idx" ON "auth"."family_accounts" USING btree ("principal_user_id");--> statement-breakpoint
CREATE INDEX "family_members_user_idx" ON "auth"."family_members" USING btree ("user_id","family_id");--> statement-breakpoint
CREATE INDEX "guardian_authorities_subject_idx" ON "auth"."guardian_authorities" USING btree ("profile_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_invitations_request_uq" ON "auth"."guardian_invitations" USING btree ("issued_by","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_invitations_token_uq" ON "auth"."guardian_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "guardian_invitations_recipient_idx" ON "auth"."guardian_invitations" USING btree ("recipient_email","state");--> statement-breakpoint
CREATE INDEX "guardian_invitations_profile_idx" ON "auth"."guardian_invitations" USING btree ("profile_id","state");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_consent_decisions_sequence_uq" ON "auth"."profile_consent_decisions" USING btree ("profile_id","purpose","context_key","user_id","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_consent_decisions_request_uq" ON "auth"."profile_consent_decisions" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "profile_consent_decisions_scope_idx" ON "auth"."profile_consent_decisions" USING btree ("profile_id","purpose","context_key");--> statement-breakpoint
CREATE INDEX "profile_guardians_user_idx" ON "auth"."profile_guardians" USING btree ("user_id","profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_guardians_principal_uq" ON "auth"."profile_guardians" USING btree ("profile_id") WHERE "auth"."profile_guardians"."role" = 'principal' and "auth"."profile_guardians"."state" = 'active';--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD CONSTRAINT "profiles_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profiles_family_idx" ON "auth"."profiles" USING btree ("family_id","status");--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD CONSTRAINT "profiles_custody_expand_ck" CHECK (
      ("auth"."profiles"."custody_kind" is null and "auth"."profiles"."family_id" is null and "auth"."profiles"."custody_institution_id" is null and "auth"."profiles"."custody_registration_id" is null and "auth"."profiles"."recovery_case_id" is null)
      or ("auth"."profiles"."custody_kind" is not null and (
      ("auth"."profiles"."custody_kind" = 'family_account' and "auth"."profiles"."family_id" is not null and "auth"."profiles"."custody_institution_id" is null and "auth"."profiles"."custody_registration_id" is null and "auth"."profiles"."recovery_case_id" is null)
      or ("auth"."profiles"."custody_kind" = 'institutional_provisional' and "auth"."profiles"."family_id" is null and "auth"."profiles"."custody_institution_id" is not null and "auth"."profiles"."custody_registration_id" is not null and "auth"."profiles"."recovery_case_id" is null)
      or ("auth"."profiles"."custody_kind" = 'recovery_pending' and "auth"."profiles"."family_id" is null and "auth"."profiles"."custody_institution_id" is null and "auth"."profiles"."custody_registration_id" is null and "auth"."profiles"."recovery_case_id" is not null)
      ))
    );