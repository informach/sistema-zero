CREATE TABLE "members"."creation_exports" (
	"profile_id" uuid NOT NULL,
	"tool" text NOT NULL,
	"item_id" varchar(128) NOT NULL,
	"format" text NOT NULL,
	"exported_at" timestamp with time zone NOT NULL,
	CONSTRAINT "creation_exports_profile_id_tool_item_id_pk" PRIMARY KEY("profile_id","tool","item_id"),
	CONSTRAINT "creation_exports_tool_check" CHECK ("members"."creation_exports"."tool" in ('pinta')),
	CONSTRAINT "creation_exports_format_check" CHECK ("members"."creation_exports"."format" in ('png', 'gif', 'folha', 'svg'))
);
--> statement-breakpoint
CREATE INDEX "creation_exports_recent_idx" ON "members"."creation_exports" USING btree ("profile_id","tool","exported_at");