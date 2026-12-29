CREATE TABLE "hub"."general_content_subjects" (
	"target_kind" text NOT NULL,
	"target_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"subject_created_at" text,
	"subject_hash" text NOT NULL,
	"accepted_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "general_content_subjects_target_kind_target_id_pk" PRIMARY KEY("target_kind","target_id"),
	CONSTRAINT "general_content_subjects_target_ck" CHECK ("hub"."general_content_subjects"."target_kind" in ('thread','comment','attachment','report','appeal')),
	CONSTRAINT "general_content_subjects_owner_ck" CHECK (("hub"."general_content_subjects"."subject_kind" is null and "hub"."general_content_subjects"."creator_account_snapshot_id" is null and "hub"."general_content_subjects"."subject_created_at" is null) or ("hub"."general_content_subjects"."subject_kind"='adult_account' and "hub"."general_content_subjects"."creator_account_snapshot_id"="hub"."general_content_subjects"."subject_id" and "hub"."general_content_subjects"."creator_account_snapshot_id" is not null and "hub"."general_content_subjects"."subject_created_at" is null) or ("hub"."general_content_subjects"."subject_kind"='learner_profile' and "hub"."general_content_subjects"."creator_account_snapshot_id" is not null and "hub"."general_content_subjects"."subject_created_at" is not null and "hub"."general_content_subjects"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$')),
	CONSTRAINT "general_content_subjects_hash_ck" CHECK ("hub"."general_content_subjects"."subject_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "hub"."general_moderation_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"moderator_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"expected_version" integer,
	"action" text NOT NULL,
	"subject" jsonb,
	"legacy_state" text NOT NULL,
	"command_hash" text NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "general_decision_effect_subject_action_uq" UNIQUE("id","subject","action"),
	CONSTRAINT "general_moderation_decisions_legacy_ck" CHECK (("hub"."general_moderation_decisions"."subject" is null and "hub"."general_moderation_decisions"."legacy_state"='classification_pending' and "hub"."general_moderation_decisions"."action" in ('hide','delete','report_resolve','report_dismiss')) or ("hub"."general_moderation_decisions"."subject" is not null and jsonb_typeof("hub"."general_moderation_decisions"."subject")='object' and "hub"."general_moderation_decisions"."legacy_state"='known')),
	CONSTRAINT "general_moderation_decisions_target_ck" CHECK ("hub"."general_moderation_decisions"."target_type" in ('thread','comment','report','subject')),
	CONSTRAINT "general_moderation_decisions_version_ck" CHECK (("hub"."general_moderation_decisions"."target_type" in ('thread','comment') and "hub"."general_moderation_decisions"."expected_version" is not null and "hub"."general_moderation_decisions"."expected_version">=0) or ("hub"."general_moderation_decisions"."target_type" in ('report','subject') and "hub"."general_moderation_decisions"."expected_version" is null))
);
--> statement-breakpoint
CREATE TABLE "hub"."general_moderation_outbox" (
	"id" uuid PRIMARY KEY NOT NULL,
	"decision_id" uuid NOT NULL,
	"decision_action" text NOT NULL,
	"subject" jsonb NOT NULL,
	"payload" jsonb NOT NULL,
	"payload_hash" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "general_outbox_qualified_payload_ck" CHECK ("hub"."general_moderation_outbox"."payload" ? 'subject' and "hub"."general_moderation_outbox"."payload"->'subject'="hub"."general_moderation_outbox"."subject" and "hub"."general_moderation_outbox"."payload"->>'kind' is not null and (("hub"."general_moderation_outbox"."payload"->>'kind' in ('community_contribution','mural_comment') and "hub"."general_moderation_outbox"."decision_action" in ('approve','appeal_accept')) or ("hub"."general_moderation_outbox"."payload"->>'kind'='mural_moderation_message' and "hub"."general_moderation_outbox"."decision_action" in ('hide','reject'))))
);
--> statement-breakpoint
CREATE TABLE "hub"."general_moderation_seen" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"subject_created_at" text,
	"seen_at" timestamp with time zone NOT NULL,
	CONSTRAINT "general_moderation_seen_subject_kind_subject_id_pk" PRIMARY KEY("subject_kind","subject_id"),
	CONSTRAINT "general_moderation_seen_owner_ck" CHECK (("hub"."general_moderation_seen"."subject_kind" is null and "hub"."general_moderation_seen"."creator_account_snapshot_id" is null and "hub"."general_moderation_seen"."subject_created_at" is null) or ("hub"."general_moderation_seen"."subject_kind"='adult_account' and "hub"."general_moderation_seen"."creator_account_snapshot_id"="hub"."general_moderation_seen"."subject_id" and "hub"."general_moderation_seen"."creator_account_snapshot_id" is not null and "hub"."general_moderation_seen"."subject_created_at" is null) or ("hub"."general_moderation_seen"."subject_kind"='learner_profile' and "hub"."general_moderation_seen"."creator_account_snapshot_id" is not null and "hub"."general_moderation_seen"."subject_created_at" is not null and "hub"."general_moderation_seen"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'))
);
--> statement-breakpoint
DROP INDEX "hub"."reactions_target_user_emoji_uq";--> statement-breakpoint
DROP INDEX "hub"."read_state_user_channel_uq";--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD COLUMN "creator_account_snapshot_id" uuid;--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD COLUMN "subject_created_at" text;--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD COLUMN "creator_account_snapshot_id" uuid;--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD COLUMN "subject_created_at" text;--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD COLUMN "creator_account_snapshot_id" uuid;--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD COLUMN "subject_created_at" text;--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_outbox" ADD CONSTRAINT "general_outbox_qualified_decision_fk" FOREIGN KEY ("decision_id","subject","decision_action") REFERENCES "hub"."general_moderation_decisions"("id","subject","action") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "general_content_subjects_owner_idx" ON "hub"."general_content_subjects" USING btree ("subject_kind","subject_id");--> statement-breakpoint
CREATE INDEX "general_moderation_decisions_target_idx" ON "hub"."general_moderation_decisions" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "general_moderation_outbox_due_idx" ON "hub"."general_moderation_outbox" USING btree ("next_attempt_at") WHERE "hub"."general_moderation_outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "mutes_bans_subject_space_idx" ON "hub"."mutes_bans" USING btree ("subject_kind","user_id","space_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reactions_subject_target_emoji_uq" ON "hub"."reactions" USING btree ("target_type","target_id","subject_kind","user_id","emoji") WHERE "hub"."reactions"."subject_kind" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "read_state_subject_channel_uq" ON "hub"."read_state" USING btree ("subject_kind","user_id","channel_id") WHERE "hub"."read_state"."subject_kind" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "reactions_target_user_emoji_uq" ON "hub"."reactions" USING btree ("target_type","target_id","user_id","emoji") WHERE "hub"."reactions"."subject_kind" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "read_state_user_channel_uq" ON "hub"."read_state" USING btree ("user_id","channel_id") WHERE "hub"."read_state"."subject_kind" is null;--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" ADD CONSTRAINT "mutes_bans_subject_ck" CHECK (("hub"."mutes_bans"."subject_kind" is null and "hub"."mutes_bans"."creator_account_snapshot_id" is null and "hub"."mutes_bans"."subject_created_at" is null) or ("hub"."mutes_bans"."subject_kind"='adult_account' and "hub"."mutes_bans"."creator_account_snapshot_id"="hub"."mutes_bans"."user_id" and "hub"."mutes_bans"."creator_account_snapshot_id" is not null and "hub"."mutes_bans"."subject_created_at" is null) or ("hub"."mutes_bans"."subject_kind"='learner_profile' and "hub"."mutes_bans"."creator_account_snapshot_id" is not null and "hub"."mutes_bans"."subject_created_at" is not null and "hub"."mutes_bans"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'));--> statement-breakpoint
ALTER TABLE "hub"."reactions" ADD CONSTRAINT "reactions_subject_ck" CHECK (("hub"."reactions"."subject_kind" is null and "hub"."reactions"."creator_account_snapshot_id" is null and "hub"."reactions"."subject_created_at" is null) or ("hub"."reactions"."subject_kind"='adult_account' and "hub"."reactions"."creator_account_snapshot_id"="hub"."reactions"."user_id" and "hub"."reactions"."creator_account_snapshot_id" is not null and "hub"."reactions"."subject_created_at" is null) or ("hub"."reactions"."subject_kind"='learner_profile' and "hub"."reactions"."creator_account_snapshot_id" is not null and "hub"."reactions"."subject_created_at" is not null and "hub"."reactions"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'));--> statement-breakpoint
ALTER TABLE "hub"."read_state" ADD CONSTRAINT "read_state_subject_ck" CHECK (("hub"."read_state"."subject_kind" is null and "hub"."read_state"."creator_account_snapshot_id" is null and "hub"."read_state"."subject_created_at" is null) or ("hub"."read_state"."subject_kind"='adult_account' and "hub"."read_state"."creator_account_snapshot_id"="hub"."read_state"."user_id" and "hub"."read_state"."creator_account_snapshot_id" is not null and "hub"."read_state"."subject_created_at" is null) or ("hub"."read_state"."subject_kind"='learner_profile' and "hub"."read_state"."creator_account_snapshot_id" is not null and "hub"."read_state"."subject_created_at" is not null and "hub"."read_state"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'));