CREATE TABLE "auth"."adult_public_identities" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"nickname" text,
	"welcome_audience" text,
	"nickname_moderated_at" timestamp with time zone,
	"nickname_moderated_by" uuid,
	"last_request_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_public_identities_version_ck" CHECK ("auth"."adult_public_identities"."version" > 0),
	CONSTRAINT "adult_public_identities_nickname_ck" CHECK ("auth"."adult_public_identities"."nickname" is null or char_length("auth"."adult_public_identities"."nickname") between 3 and 24),
	CONSTRAINT "adult_public_identities_audience_ck" CHECK ("auth"."adult_public_identities"."welcome_audience" is null or "auth"."adult_public_identities"."welcome_audience" in ('just_me','me_and_child_now','child_later')),
	CONSTRAINT "adult_public_identities_moderation_ck" CHECK (("auth"."adult_public_identities"."nickname_moderated_at" is null) = ("auth"."adult_public_identities"."nickname_moderated_by" is null)),
	CONSTRAINT "adult_public_identities_dates_ck" CHECK ("auth"."adult_public_identities"."updated_at" >= "auth"."adult_public_identities"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."family_adult_invitations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"issued_by" uuid NOT NULL,
	"recipient_email" text NOT NULL,
	"token_hash" text NOT NULL,
	"state" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_by" uuid,
	"accepted_at" timestamp with time zone,
	"terms_version" text,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "family_adult_invitations_hash_ck" CHECK ("auth"."family_adult_invitations"."token_hash" ~ '^[0-9a-f]{64}$' and "auth"."family_adult_invitations"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "family_adult_invitations_version_ck" CHECK ("auth"."family_adult_invitations"."version" > 0),
	CONSTRAINT "family_adult_invitations_state_ck" CHECK ("auth"."family_adult_invitations"."state" in ('pending','accepted','withdrawn','expired')),
	CONSTRAINT "family_adult_invitations_recipient_ck" CHECK ("auth"."family_adult_invitations"."recipient_email" = lower(btrim("auth"."family_adult_invitations"."recipient_email")) and char_length("auth"."family_adult_invitations"."recipient_email") between 3 and 254),
	CONSTRAINT "family_adult_invitations_accepted_ck" CHECK (("auth"."family_adult_invitations"."state" = 'accepted' and "auth"."family_adult_invitations"."accepted_by" is not null and "auth"."family_adult_invitations"."accepted_at" is not null and "auth"."family_adult_invitations"."terms_version" is not null) or ("auth"."family_adult_invitations"."state" <> 'accepted' and "auth"."family_adult_invitations"."accepted_by" is null and "auth"."family_adult_invitations"."accepted_at" is null and "auth"."family_adult_invitations"."terms_version" is null)),
	CONSTRAINT "family_adult_invitations_dates_ck" CHECK ("auth"."family_adult_invitations"."expires_at" > "auth"."family_adult_invitations"."created_at")
);
--> statement-breakpoint
CREATE TABLE "auth"."family_member_exits" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"recorded_by" uuid NOT NULL,
	"ended_guardianships" uuid[] NOT NULL,
	"exited_at" timestamp with time zone NOT NULL,
	"request_id" uuid NOT NULL,
	"review_reason" text,
	"review_note" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "family_member_exits_version_ck" CHECK ("auth"."family_member_exits"."version" > 0),
	CONSTRAINT "family_member_exits_kind_ck" CHECK ("auth"."family_member_exits"."kind" in ('left','removed')),
	CONSTRAINT "family_member_exits_review_ck" CHECK (("auth"."family_member_exits"."review_reason" is null and "auth"."family_member_exits"."review_note" is null and "auth"."family_member_exits"."reviewed_by" is null and "auth"."family_member_exits"."reviewed_at" is null) or ("auth"."family_member_exits"."review_reason" in ('death','security','responsibility_change') and char_length("auth"."family_member_exits"."review_note") between 10 and 1000 and "auth"."family_member_exits"."reviewed_by" is not null and "auth"."family_member_exits"."reviewed_at" is not null)),
	CONSTRAINT "family_member_exits_guardianships_ck" CHECK (cardinality("auth"."family_member_exits"."ended_guardianships") <= 100)
);
--> statement-breakpoint
ALTER TABLE "auth"."adult_public_identities" ADD CONSTRAINT "adult_public_identities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."family_adult_invitations" ADD CONSTRAINT "family_adult_invitations_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."family_member_exits" ADD CONSTRAINT "family_member_exits_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "family_adult_invitations_request_uq" ON "auth"."family_adult_invitations" USING btree ("issued_by","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "family_adult_invitations_token_uq" ON "auth"."family_adult_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "family_adult_invitations_pending_uq" ON "auth"."family_adult_invitations" USING btree ("family_id") WHERE "auth"."family_adult_invitations"."state" = 'pending';--> statement-breakpoint
CREATE INDEX "family_adult_invitations_recipient_idx" ON "auth"."family_adult_invitations" USING btree ("recipient_email","state");--> statement-breakpoint
CREATE UNIQUE INDEX "family_member_exits_request_uq" ON "auth"."family_member_exits" USING btree ("recorded_by","request_id");--> statement-breakpoint
CREATE INDEX "family_member_exits_family_idx" ON "auth"."family_member_exits" USING btree ("family_id","exited_at");