CREATE TABLE "multiplayer"."room_journal_purges" (
	"room_id" uuid PRIMARY KEY NOT NULL,
	"purged_at" timestamp with time zone NOT NULL,
	"objects" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."room_journal_purges" ADD CONSTRAINT "room_journal_purges_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rooms_closed_at_idx" ON "multiplayer"."rooms" USING btree ("closed_at") WHERE "multiplayer"."rooms"."status" = 'closed';