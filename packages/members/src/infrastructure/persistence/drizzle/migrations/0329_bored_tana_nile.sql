ALTER TYPE "members"."coin_source_type" ADD VALUE 'track_chest';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'track_chest';--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "chest_xp" integer;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "chest_coins" integer;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_chest_check" CHECK (("members"."editorial_tracks"."chest_xp" is null and "members"."editorial_tracks"."chest_coins" is null) or ("members"."editorial_tracks"."chest_xp" between 0 and 500 and "members"."editorial_tracks"."chest_coins" between 0 and 300));