CREATE TABLE "members"."studio_game_marks" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolution" text,
	CONSTRAINT "studio_game_marks_kind_check" CHECK ("members"."studio_game_marks"."kind" in ('removed', 'rename')),
	CONSTRAINT "studio_game_marks_item_check" CHECK ("members"."studio_game_marks"."item_id" ~ '^[A-Za-z0-9_-]{1,64}$'),
	CONSTRAINT "studio_game_marks_name_check" CHECK (char_length("members"."studio_game_marks"."name") between 1 and 200 and ("members"."studio_game_marks"."kind" <> 'rename' or char_length("members"."studio_game_marks"."name") <= 60)),
	CONSTRAINT "studio_game_marks_resolution_check" CHECK (("members"."studio_game_marks"."resolved_at" is null) = ("members"."studio_game_marks"."resolution" is null) and ("members"."studio_game_marks"."resolution" is null or ("members"."studio_game_marks"."resolution" in ('restored', 'deleted', 'applied', 'replaced', 'canceled') and ("members"."studio_game_marks"."kind" = 'removed') = ("members"."studio_game_marks"."resolution" in ('restored', 'deleted')))))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "studio_game_marks_open_uq" ON "members"."studio_game_marks" USING btree ("profile_id","item_id","kind") WHERE "members"."studio_game_marks"."resolved_at" is null;--> statement-breakpoint
CREATE INDEX "studio_game_marks_profile_idx" ON "members"."studio_game_marks" USING btree ("profile_id","kind","resolved_at");