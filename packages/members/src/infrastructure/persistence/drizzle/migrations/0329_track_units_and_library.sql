ALTER TYPE "members"."coin_source_type" ADD VALUE 'track_chest';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'track_chest';--> statement-breakpoint
CREATE TABLE "members"."editorial_track_units" (
	"id" uuid PRIMARY KEY NOT NULL,
	"track_id" uuid NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"chest_xp" integer,
	"chest_coins" integer,
	"summary" text,
	"animation" jsonb,
	CONSTRAINT "editorial_track_units_summary_check" CHECK ("members"."editorial_track_units"."summary" is null or char_length("members"."editorial_track_units"."summary") <= 200),
	CONSTRAINT "editorial_track_units_title_check" CHECK (char_length("members"."editorial_track_units"."title") between 3 and 80),
	CONSTRAINT "editorial_track_units_position_check" CHECK ("members"."editorial_track_units"."position" >= 0),
	CONSTRAINT "editorial_track_units_chest_check" CHECK (("members"."editorial_track_units"."chest_xp" is null and "members"."editorial_track_units"."chest_coins" is null) or ("members"."editorial_track_units"."chest_xp" between 0 and 500 and "members"."editorial_track_units"."chest_coins" between 0 and 300))
);
--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" DROP CONSTRAINT "editorial_track_items_kind_check";--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD COLUMN "library_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD COLUMN "unit_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_units" ADD CONSTRAINT "editorial_track_units_track_id_editorial_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "members"."editorial_tracks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "editorial_track_units_track_idx" ON "members"."editorial_track_units" USING btree ("track_id","position");--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_library_id_activity_libraries_id_fk" FOREIGN KEY ("library_id") REFERENCES "members"."activity_libraries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_unit_id_editorial_track_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "members"."editorial_track_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_track_items_library_uq" ON "members"."editorial_track_items" USING btree ("track_id","library_id") WHERE "members"."editorial_track_items"."library_id" is not null;--> statement-breakpoint
CREATE INDEX "editorial_track_items_library_idx" ON "members"."editorial_track_items" USING btree ("library_id");--> statement-breakpoint
CREATE INDEX "editorial_track_items_unit_idx" ON "members"."editorial_track_items" USING btree ("unit_id");--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_kind_check" CHECK (("members"."editorial_track_items"."kind" = 'course' and "members"."editorial_track_items"."course_id" is not null and "members"."editorial_track_items"."activity_id" is null and "members"."editorial_track_items"."library_id" is null) or ("members"."editorial_track_items"."kind" = 'activity' and "members"."editorial_track_items"."activity_id" is not null and "members"."editorial_track_items"."course_id" is null and "members"."editorial_track_items"."library_id" is null) or ("members"."editorial_track_items"."kind" = 'library' and "members"."editorial_track_items"."library_id" is not null and "members"."editorial_track_items"."course_id" is null and "members"."editorial_track_items"."activity_id" is null));