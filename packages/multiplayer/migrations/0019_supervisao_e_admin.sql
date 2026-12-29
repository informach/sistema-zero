CREATE TABLE "multiplayer"."moderation_decisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"room_id" uuid,
	"report_id" uuid,
	"actor_account_id" uuid NOT NULL,
	"actor_role" text NOT NULL,
	"reason" text NOT NULL,
	"correlation_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_decision_kind_allowed" CHECK (("multiplayer"."moderation_decisions"."kind" in ('room-close','report-resolve','report-close-room')) is true),
	CONSTRAINT "moderation_decision_reason_length" CHECK ((char_length("multiplayer"."moderation_decisions"."reason") between 3 and 500) is true),
	CONSTRAINT "moderation_decision_role_shape" CHECK (("multiplayer"."moderation_decisions"."actor_role" ~ '^[a-z][a-z_]{0,31}$') is true)
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD COLUMN "title" varchar(60);--> statement-breakpoint
ALTER TABLE "multiplayer"."moderation_decisions" ADD CONSTRAINT "moderation_decisions_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."moderation_decisions" ADD CONSTRAINT "moderation_decisions_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "multiplayer"."reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "moderation_decision_report_uq" ON "multiplayer"."moderation_decisions" USING btree ("report_id") WHERE "multiplayer"."moderation_decisions"."report_id" is not null;--> statement-breakpoint
CREATE INDEX "moderation_decision_room_idx" ON "multiplayer"."moderation_decisions" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "moderation_decision_time_idx" ON "multiplayer"."moderation_decisions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "rooms_created_at_idx" ON "multiplayer"."rooms" USING btree ("created_at");