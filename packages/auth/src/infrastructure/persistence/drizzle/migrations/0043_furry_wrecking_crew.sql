CREATE TABLE "auth"."guardian_creation_declarations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"policy_review_ref" uuid NOT NULL,
	"body_sha256" text NOT NULL,
	"accepted_at" timestamp with time zone NOT NULL,
	CONSTRAINT "guardian_creation_declarations_identity_uq" UNIQUE("id","profile_id","user_id"),
	CONSTRAINT "guardian_creation_declarations_profile_uq" UNIQUE("profile_id"),
	CONSTRAINT "guardian_creation_declarations_request_uq" UNIQUE("user_id","request_id")
);
--> statement-breakpoint
CREATE TABLE "auth"."profile_creation_intents" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"family_id" uuid NOT NULL,
	"family_version" integer NOT NULL,
	"authority_ref" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" integer NOT NULL,
	"allocation_id" uuid NOT NULL,
	"reservation_operation_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_creation_intents_request_uq" UNIQUE("user_id","request_id"),
	CONSTRAINT "profile_creation_intents_allocation_uq" UNIQUE("allocation_id"),
	CONSTRAINT "profile_creation_intents_reservation_uq" UNIQUE("reservation_operation_id"),
	CONSTRAINT "profile_creation_intents_hash_ck" CHECK ("auth"."profile_creation_intents"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "profile_creation_intents_versions_ck" CHECK ("auth"."profile_creation_intents"."family_version" > 0 and "auth"."profile_creation_intents"."source_version" > 0),
	CONSTRAINT "profile_creation_intents_kind_ck" CHECK ("auth"."profile_creation_intents"."source_kind" in ('purchase','institution_contract','institution_link','scholarship','manual','legacy','work_continuity'))
);
--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" DROP CONSTRAINT "guardian_authorities_method_ck";--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" DROP CONSTRAINT "profile_guardians_accepted_ck";--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" DROP CONSTRAINT "profile_guardians_basis_ck";--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD COLUMN "creation_declaration_ref" uuid;--> statement-breakpoint
ALTER TABLE "auth"."guardian_creation_declarations" ADD CONSTRAINT "guardian_creation_declarations_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_creation_declarations" ADD CONSTRAINT "guardian_creation_declarations_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_creation_declarations" ADD CONSTRAINT "guardian_creation_declarations_review_fk" FOREIGN KEY ("policy_review_ref","policy_id","body_sha256") REFERENCES "auth"."guardianship_policy_reviews"("id","policy_id","body_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_creation_intents" ADD CONSTRAINT "profile_creation_intents_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_creation_intents" ADD CONSTRAINT "profile_creation_intents_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."profile_creation_intents" ADD CONSTRAINT "profile_creation_intents_authority_fk" FOREIGN KEY ("authority_ref","profile_id","user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD CONSTRAINT "guardian_authorities_declaration_fk" FOREIGN KEY ("creation_declaration_ref","profile_id","user_id") REFERENCES "auth"."guardian_creation_declarations"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD CONSTRAINT "guardian_authorities_declaration_ck" CHECK (
      ("auth"."guardian_authorities"."method" = 'parental_declaration' and "auth"."guardian_authorities"."creation_declaration_ref" is not null
        and "auth"."guardian_authorities"."evidence_ref" = "auth"."guardian_authorities"."creation_declaration_ref"
        and "auth"."guardian_authorities"."purpose" = 'initial_profile_guardianship'
        and "auth"."guardian_authorities"."parent_authority_id" is null and "auth"."guardian_authorities"."verified_by" is null)
      or ("auth"."guardian_authorities"."method" <> 'parental_declaration' and "auth"."guardian_authorities"."creation_declaration_ref" is null)
    );--> statement-breakpoint
ALTER TABLE "auth"."guardian_authorities" ADD CONSTRAINT "guardian_authorities_method_ck" CHECK ("auth"."guardian_authorities"."method" in ('legacy_owner_record','manual_review','invitation_chain','parental_declaration'));--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" ADD CONSTRAINT "profile_guardians_accepted_ck" CHECK ("auth"."profile_guardians"."state" <> 'active' or "auth"."profile_guardians"."activation_basis" not in ('accepted_invitation','accepted_creation_declaration') or "auth"."profile_guardians"."accepted_at" is not null);--> statement-breakpoint
ALTER TABLE "auth"."profile_guardians" ADD CONSTRAINT "profile_guardians_basis_ck" CHECK ("auth"."profile_guardians"."activation_basis" in ('preserved_legacy_owner','accepted_invitation','verified_transfer','accepted_creation_declaration'));