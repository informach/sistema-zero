CREATE TABLE "multiplayer"."room_blocks" (
	"room_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"blocked_by_profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_blocks_room_id_profile_id_pk" PRIMARY KEY("room_id","profile_id"),
	CONSTRAINT "room_block_not_self" CHECK (("multiplayer"."room_blocks"."profile_id" <> "multiplayer"."room_blocks"."blocked_by_profile_id") is true)
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "participant_account_id" uuid;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "participant_audience" text;--> statement-breakpoint
ALTER TABLE "multiplayer"."room_blocks" ADD CONSTRAINT "room_blocks_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_participant_audience_allowed" CHECK (("multiplayer"."admission_requests"."participant_audience" is null or "multiplayer"."admission_requests"."participant_audience" in ('kids','adult')) is true);