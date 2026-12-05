CREATE TABLE "auth"."institution_access_tickets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"institution_name" text NOT NULL,
	"class_name" text NOT NULL,
	"generation" integer NOT NULL,
	"state" text NOT NULL,
	"failed_attempts" integer DEFAULT 0 NOT NULL,
	"locked_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"issued_by" uuid NOT NULL,
	"redeemed_by" uuid,
	"redeemed_at" timestamp with time zone,
	"redeemed_profile_id" uuid,
	"redemption_mode" text,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "institution_access_tickets_hash_ck" CHECK ("auth"."institution_access_tickets"."code_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "institution_access_tickets_state_ck" CHECK ("auth"."institution_access_tickets"."state" in ('pending','redeemed','replaced','cancelled')),
	CONSTRAINT "institution_access_tickets_generation_ck" CHECK ("auth"."institution_access_tickets"."generation" > 0),
	CONSTRAINT "institution_access_tickets_text_ck" CHECK (char_length("auth"."institution_access_tickets"."institution_name") between 1 and 160 and char_length("auth"."institution_access_tickets"."class_name") between 1 and 40),
	CONSTRAINT "institution_access_tickets_attempts_ck" CHECK ("auth"."institution_access_tickets"."failed_attempts" between 0 and 5 and ("auth"."institution_access_tickets"."locked_at" is not null) = ("auth"."institution_access_tickets"."failed_attempts" >= 5)),
	CONSTRAINT "institution_access_tickets_redeemed_ck" CHECK (
      ("auth"."institution_access_tickets"."state" = 'redeemed' and "auth"."institution_access_tickets"."redeemed_by" is not null and "auth"."institution_access_tickets"."redeemed_at" is not null and "auth"."institution_access_tickets"."redeemed_profile_id" is not null and "auth"."institution_access_tickets"."redemption_mode" is not null and "auth"."institution_access_tickets"."redemption_mode" in ('link_existing','take_provisional'))
      or ("auth"."institution_access_tickets"."state" <> 'redeemed' and "auth"."institution_access_tickets"."redeemed_by" is null and "auth"."institution_access_tickets"."redeemed_at" is null and "auth"."institution_access_tickets"."redeemed_profile_id" is null and "auth"."institution_access_tickets"."redemption_mode" is null)
    ),
	CONSTRAINT "institution_access_tickets_ended_ck" CHECK (("auth"."institution_access_tickets"."state" in ('replaced','cancelled')) = ("auth"."institution_access_tickets"."ended_at" is not null)),
	CONSTRAINT "institution_access_tickets_dates_ck" CHECK ("auth"."institution_access_tickets"."expires_at" > "auth"."institution_access_tickets"."created_at" and "auth"."institution_access_tickets"."expires_at" <= "auth"."institution_access_tickets"."created_at" + interval '30 days')
);
--> statement-breakpoint
CREATE TABLE "auth"."institution_badges" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"qr_hash" text NOT NULL,
	"nickname" text NOT NULL,
	"class_name" text NOT NULL,
	"institution_name" text NOT NULL,
	"generation" integer NOT NULL,
	"state" text NOT NULL,
	"valid_until" timestamp with time zone NOT NULL,
	"issued_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "institution_badges_hash_ck" CHECK ("auth"."institution_badges"."code_hash" ~ '^[0-9a-f]{64}$' and "auth"."institution_badges"."qr_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "institution_badges_state_ck" CHECK ("auth"."institution_badges"."state" in ('active','replaced','revoked')),
	CONSTRAINT "institution_badges_ended_ck" CHECK (("auth"."institution_badges"."state" = 'active') = ("auth"."institution_badges"."ended_at" is null)),
	CONSTRAINT "institution_badges_generation_ck" CHECK ("auth"."institution_badges"."generation" > 0),
	CONSTRAINT "institution_badges_text_ck" CHECK (char_length("auth"."institution_badges"."nickname") between 1 and 24 and char_length("auth"."institution_badges"."class_name") between 1 and 40 and char_length("auth"."institution_badges"."institution_name") between 1 and 160),
	CONSTRAINT "institution_badges_dates_ck" CHECK ("auth"."institution_badges"."valid_until" > "auth"."institution_badges"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."institution_device_codes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"institution_name" text NOT NULL,
	"code_hash" text NOT NULL,
	"label" text NOT NULL,
	"location" text,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"consumed_device_id" uuid,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "institution_device_codes_hash_ck" CHECK ("auth"."institution_device_codes"."code_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "institution_device_codes_consumed_ck" CHECK (("auth"."institution_device_codes"."consumed_at" is null) = ("auth"."institution_device_codes"."consumed_device_id" is null) and ("auth"."institution_device_codes"."consumed_at" is null or "auth"."institution_device_codes"."revoked_at" is null)),
	CONSTRAINT "institution_device_codes_text_ck" CHECK (char_length("auth"."institution_device_codes"."label") between 2 and 40 and ("auth"."institution_device_codes"."location" is null or char_length("auth"."institution_device_codes"."location") between 1 and 60) and char_length("auth"."institution_device_codes"."institution_name") between 1 and 160),
	CONSTRAINT "institution_device_codes_dates_ck" CHECK ("auth"."institution_device_codes"."expires_at" > "auth"."institution_device_codes"."created_at" and "auth"."institution_device_codes"."expires_at" <= "auth"."institution_device_codes"."created_at" + interval '10 minutes')
);
--> statement-breakpoint
CREATE TABLE "auth"."institution_devices" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"institution_name" text NOT NULL,
	"label" text NOT NULL,
	"location" text,
	"token_hash" text,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_entry_at" timestamp with time zone,
	"last_class_name" text,
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	"revoke_reason" text,
	CONSTRAINT "institution_devices_credential_ck" CHECK (
      ("auth"."institution_devices"."token_hash" is not null and "auth"."institution_devices"."token_hash" ~ '^[0-9a-f]{64}$' and "auth"."institution_devices"."revoked_at" is null and "auth"."institution_devices"."revoked_by" is null and "auth"."institution_devices"."revoke_reason" is null)
      or ("auth"."institution_devices"."token_hash" is null and "auth"."institution_devices"."revoked_at" is not null and "auth"."institution_devices"."revoke_reason" is not null and (("auth"."institution_devices"."revoke_reason" = 'equipe' and "auth"."institution_devices"."revoked_by" is not null) or ("auth"."institution_devices"."revoke_reason" = 'tablet' and "auth"."institution_devices"."revoked_by" is null)))
    ),
	CONSTRAINT "institution_devices_text_ck" CHECK (char_length("auth"."institution_devices"."label") between 2 and 40 and ("auth"."institution_devices"."location" is null or char_length("auth"."institution_devices"."location") between 1 and 60) and char_length("auth"."institution_devices"."institution_name") between 1 and 160 and ("auth"."institution_devices"."last_class_name" is null or char_length("auth"."institution_devices"."last_class_name") between 1 and 40)),
	CONSTRAINT "institution_devices_dates_ck" CHECK ("auth"."institution_devices"."expires_at" > "auth"."institution_devices"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."institution_learner_profiles" (
	"institution_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"provisional_profile_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"link_mode" text,
	"linked_by" uuid,
	"linked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "institution_learner_profiles_pk" PRIMARY KEY("institution_id","registration_id"),
	CONSTRAINT "institution_learner_profiles_hash_ck" CHECK ("auth"."institution_learner_profiles"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "institution_learner_profiles_link_ck" CHECK (
      ("auth"."institution_learner_profiles"."link_mode" is null and "auth"."institution_learner_profiles"."linked_by" is null and "auth"."institution_learner_profiles"."linked_at" is null and "auth"."institution_learner_profiles"."profile_id" = "auth"."institution_learner_profiles"."provisional_profile_id")
      or ("auth"."institution_learner_profiles"."link_mode" is not null and "auth"."institution_learner_profiles"."link_mode" = 'take_provisional' and "auth"."institution_learner_profiles"."linked_by" is not null and "auth"."institution_learner_profiles"."linked_at" is not null and "auth"."institution_learner_profiles"."profile_id" = "auth"."institution_learner_profiles"."provisional_profile_id")
      or ("auth"."institution_learner_profiles"."link_mode" is not null and "auth"."institution_learner_profiles"."link_mode" = 'link_existing' and "auth"."institution_learner_profiles"."linked_by" is not null and "auth"."institution_learner_profiles"."linked_at" is not null and "auth"."institution_learner_profiles"."profile_id" <> "auth"."institution_learner_profiles"."provisional_profile_id")
    ),
	CONSTRAINT "institution_learner_profiles_dates_ck" CHECK ("auth"."institution_learner_profiles"."updated_at" >= "auth"."institution_learner_profiles"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."institution_school_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"badge_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"idle_expires_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"end_reason" text,
	CONSTRAINT "institution_school_sessions_end_ck" CHECK (("auth"."institution_school_sessions"."ended_at" is null) = ("auth"."institution_school_sessions"."end_reason" is null) and ("auth"."institution_school_sessions"."end_reason" is null or "auth"."institution_school_sessions"."end_reason" in ('saiu','outro_aluno','outro_tablet','tablet_desligado','cracha_cancelado','perfil_ligado','matricula_encerrada'))),
	CONSTRAINT "institution_school_sessions_dates_ck" CHECK ("auth"."institution_school_sessions"."idle_expires_at" > "auth"."institution_school_sessions"."created_at" and "auth"."institution_school_sessions"."idle_expires_at" <= "auth"."institution_school_sessions"."expires_at" and "auth"."institution_school_sessions"."expires_at" <= "auth"."institution_school_sessions"."created_at" + interval '4 hours')
);
--> statement-breakpoint
ALTER TABLE "auth"."profiles" ALTER COLUMN "account_user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."institution_access_tickets" ADD CONSTRAINT "institution_access_tickets_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_access_tickets" ADD CONSTRAINT "institution_access_tickets_redeemed_profile_id_profiles_id_fk" FOREIGN KEY ("redeemed_profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_access_tickets" ADD CONSTRAINT "institution_access_tickets_learner_fk" FOREIGN KEY ("institution_id","registration_id") REFERENCES "auth"."institution_learner_profiles"("institution_id","registration_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_badges" ADD CONSTRAINT "institution_badges_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_badges" ADD CONSTRAINT "institution_badges_learner_fk" FOREIGN KEY ("institution_id","registration_id") REFERENCES "auth"."institution_learner_profiles"("institution_id","registration_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_device_codes" ADD CONSTRAINT "institution_device_codes_consumed_device_id_institution_devices_id_fk" FOREIGN KEY ("consumed_device_id") REFERENCES "auth"."institution_devices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_learner_profiles" ADD CONSTRAINT "institution_learner_profiles_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_learner_profiles" ADD CONSTRAINT "institution_learner_profiles_provisional_profile_id_profiles_id_fk" FOREIGN KEY ("provisional_profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_school_sessions" ADD CONSTRAINT "institution_school_sessions_device_id_institution_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "auth"."institution_devices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_school_sessions" ADD CONSTRAINT "institution_school_sessions_badge_id_institution_badges_id_fk" FOREIGN KEY ("badge_id") REFERENCES "auth"."institution_badges"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."institution_school_sessions" ADD CONSTRAINT "institution_school_sessions_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "institution_access_tickets_code_uq" ON "auth"."institution_access_tickets" USING btree ("code_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_access_tickets_generation_uq" ON "auth"."institution_access_tickets" USING btree ("institution_id","registration_id","generation");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_access_tickets_pending_uq" ON "auth"."institution_access_tickets" USING btree ("institution_id","registration_id") WHERE "auth"."institution_access_tickets"."state" = 'pending';--> statement-breakpoint
CREATE UNIQUE INDEX "institution_badges_code_uq" ON "auth"."institution_badges" USING btree ("code_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_badges_qr_uq" ON "auth"."institution_badges" USING btree ("qr_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_badges_generation_uq" ON "auth"."institution_badges" USING btree ("institution_id","registration_id","generation");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_badges_active_uq" ON "auth"."institution_badges" USING btree ("institution_id","registration_id") WHERE "auth"."institution_badges"."state" = 'active';--> statement-breakpoint
CREATE INDEX "institution_badges_profile_idx" ON "auth"."institution_badges" USING btree ("profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_device_codes_code_uq" ON "auth"."institution_device_codes" USING btree ("code_hash");--> statement-breakpoint
CREATE INDEX "institution_device_codes_open_idx" ON "auth"."institution_device_codes" USING btree ("institution_id","created_by") WHERE "auth"."institution_device_codes"."consumed_at" is null and "auth"."institution_device_codes"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "institution_device_codes_expires_idx" ON "auth"."institution_device_codes" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_devices_token_uq" ON "auth"."institution_devices" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "institution_devices_institution_idx" ON "auth"."institution_devices" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_learner_profiles_provisional_uq" ON "auth"."institution_learner_profiles" USING btree ("provisional_profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_learner_profiles_profile_uq" ON "auth"."institution_learner_profiles" USING btree ("institution_id","profile_id");--> statement-breakpoint
CREATE INDEX "institution_learner_profiles_profile_idx" ON "auth"."institution_learner_profiles" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "institution_learner_profiles_updated_idx" ON "auth"."institution_learner_profiles" USING btree ("updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_school_sessions_open_device_uq" ON "auth"."institution_school_sessions" USING btree ("device_id") WHERE "auth"."institution_school_sessions"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "institution_school_sessions_open_badge_idx" ON "auth"."institution_school_sessions" USING btree ("badge_id") WHERE "auth"."institution_school_sessions"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "institution_school_sessions_open_profile_idx" ON "auth"."institution_school_sessions" USING btree ("profile_id") WHERE "auth"."institution_school_sessions"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "institution_school_sessions_expires_idx" ON "auth"."institution_school_sessions" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD CONSTRAINT "profiles_owner_custody_ck" CHECK ("auth"."profiles"."account_user_id" is not null or ("auth"."profiles"."custody_kind" is not null and "auth"."profiles"."custody_kind" = 'institutional_provisional'));