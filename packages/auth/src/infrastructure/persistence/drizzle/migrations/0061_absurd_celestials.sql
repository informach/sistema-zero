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
ALTER TABLE "auth"."profile_adult_delegations" ADD CONSTRAINT "profile_adult_delegations_profile_id_profile_adult_owners_profile_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profile_adult_owners"("profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_delegations" ADD CONSTRAINT "profile_adult_delegations_guardian_user_id_users_id_fk" FOREIGN KEY ("guardian_user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_adult_owners" ADD CONSTRAINT "profile_adult_owners_invitation_id_profile_continuity_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "auth"."profile_continuity_invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_continuity_invitations" ADD CONSTRAINT "profile_continuity_invitations_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_continuity_invitations" ADD CONSTRAINT "profile_continuity_invitations_confirmer_user_id_users_id_fk" FOREIGN KEY ("confirmer_user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_user_uq" ON "auth"."profile_adult_owners" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_invitation_uq" ON "auth"."profile_adult_owners" USING btree ("invitation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_adult_owner_contact_proof_uq" ON "auth"."profile_adult_owners" USING btree ("contact_proof_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_continuity_invitation_token_uq" ON "auth"."profile_continuity_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_continuity_invitation_pending_uq" ON "auth"."profile_continuity_invitations" USING btree ("profile_id") WHERE "auth"."profile_continuity_invitations"."state" = 'pending';--> statement-breakpoint
CREATE INDEX "profile_continuity_invitation_confirmer_idx" ON "auth"."profile_continuity_invitations" USING btree ("confirmer_user_id","profile_id");