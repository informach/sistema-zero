DROP INDEX "members"."studio_game_marks_open_uq";--> statement-breakpoint
ALTER TABLE "members"."studio_game_marks" ADD COLUMN "tool" text DEFAULT 'studio' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "studio_game_marks_open_tool_uq" ON "members"."studio_game_marks" USING btree ("profile_id","tool","item_id","kind") WHERE "members"."studio_game_marks"."resolved_at" is null;--> statement-breakpoint
ALTER TABLE "members"."studio_game_marks" ADD CONSTRAINT "studio_game_marks_tool_check" CHECK ("members"."studio_game_marks"."tool" in ('studio', 'pinta'));