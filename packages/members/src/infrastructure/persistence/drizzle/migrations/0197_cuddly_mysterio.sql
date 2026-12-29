CREATE TABLE "members"."system_team_broadcast_recipients" (
	"broadcast_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"profile_snapshot" jsonb NOT NULL,
	"display_name" text NOT NULL,
	"conversation_id" uuid NOT NULL,
	"message_id" uuid NOT NULL,
	"status" text NOT NULL,
	"cancellation_reason" text,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "system_team_broadcast_recipients_broadcast_id_profile_id_pk" PRIMARY KEY("broadcast_id","profile_id"),
	CONSTRAINT "system_team_broadcast_recipients_conversation_uq" UNIQUE("conversation_id"),
	CONSTRAINT "system_team_broadcast_recipients_message_uq" UNIQUE("message_id"),
	CONSTRAINT "system_team_broadcast_recipients_state_check" CHECK ("members"."system_team_broadcast_recipients"."status" in ('pending','delivered','cancelled') and (("members"."system_team_broadcast_recipients"."status"='delivered')=("members"."system_team_broadcast_recipients"."delivered_at" is not null)) and (("members"."system_team_broadcast_recipients"."status"='cancelled')=("members"."system_team_broadcast_recipients"."cancellation_reason" is not null))),
	CONSTRAINT "system_team_broadcast_recipients_reason_check" CHECK ("members"."system_team_broadcast_recipients"."cancellation_reason" is null or "members"."system_team_broadcast_recipients"."cancellation_reason" in ('profile_missing','profile_archived','admission_pending','custody_changed','identity_changed','profile_erased','author_removed','cancelled_by_author'))
);
--> statement-breakpoint
CREATE TABLE "members"."system_team_broadcasts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"actor_id" uuid NOT NULL,
	"command" jsonb NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"state" text NOT NULL,
	"prepared_authority" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"confirmed_authority" jsonb,
	"confirmation" jsonb,
	"confirmed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "system_team_broadcasts_state_check" CHECK ("members"."system_team_broadcasts"."purpose"='system_team_broadcast_v1' and "members"."system_team_broadcasts"."state" in ('draft','confirmed','cancelled') and ("members"."system_team_broadcasts"."state"<>'draft' or ("members"."system_team_broadcasts"."confirmed_at" is null and "members"."system_team_broadcasts"."confirmed_authority" is null and "members"."system_team_broadcasts"."confirmation" is null)) and (("members"."system_team_broadcasts"."confirmed_at" is null and "members"."system_team_broadcasts"."confirmed_authority" is null and "members"."system_team_broadcasts"."confirmation" is null) or ("members"."system_team_broadcasts"."confirmed_at" is not null and "members"."system_team_broadcasts"."confirmed_authority" is not null and "members"."system_team_broadcasts"."confirmation" is not null)) and ("members"."system_team_broadcasts"."state"<>'confirmed' or "members"."system_team_broadcasts"."confirmed_at" is not null) and (("members"."system_team_broadcasts"."state"='cancelled')=("members"."system_team_broadcasts"."cancelled_at" is not null))),
	CONSTRAINT "system_team_broadcasts_hash_check" CHECK ("members"."system_team_broadcasts"."request_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."system_team_broadcast_recipients" ADD CONSTRAINT "system_team_broadcast_recipients_broadcast_fk" FOREIGN KEY ("broadcast_id") REFERENCES "members"."system_team_broadcasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "system_team_broadcast_recipients_pending_idx" ON "members"."system_team_broadcast_recipients" USING btree ("broadcast_id","status","profile_id");--> statement-breakpoint
CREATE INDEX "system_team_broadcasts_queue_idx" ON "members"."system_team_broadcasts" USING btree ("state","confirmed_at","id");