ALTER TABLE "multiplayer"."room_checkpoints" DROP CONSTRAINT "room_checkpoints_room_id_generation_cursor_pk";--> statement-breakpoint
ALTER TABLE "multiplayer"."room_checkpoints" ADD CONSTRAINT "room_checkpoints_room_id_generation_tick_pk" PRIMARY KEY("room_id","generation","tick");--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD COLUMN "recovery_deadline" timestamp with time zone;