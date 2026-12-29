CREATE TABLE "members"."guardian_creation_drops" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"tool" text NOT NULL,
	"object_key" text NOT NULL,
	"file_name" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"status" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"imported_at" timestamp with time zone,
	"canceled_at" timestamp with time zone,
	CONSTRAINT "guardian_creation_drops_tool_check" CHECK ("members"."guardian_creation_drops"."tool" in ('pinta', 'molda')),
	CONSTRAINT "guardian_creation_drops_status_check" CHECK ("members"."guardian_creation_drops"."status" in ('pending', 'imported', 'canceled')),
	CONSTRAINT "guardian_creation_drops_object_check" CHECK ("members"."guardian_creation_drops"."object_key" = ('creations/' || "members"."guardian_creation_drops"."profile_id"::text || '/envios-do-responsavel/' || "members"."guardian_creation_drops"."tool" || '/' || "members"."guardian_creation_drops"."id"::text)),
	CONSTRAINT "guardian_creation_drops_file_name_check" CHECK (char_length("members"."guardian_creation_drops"."file_name") between 1 and 120),
	CONSTRAINT "guardian_creation_drops_size_check" CHECK ("members"."guardian_creation_drops"."size_bytes" >= 1 and (("members"."guardian_creation_drops"."tool" = 'pinta' and "members"."guardian_creation_drops"."size_bytes" <= 33554432) or ("members"."guardian_creation_drops"."tool" = 'molda' and "members"."guardian_creation_drops"."size_bytes" <= 67108864))),
	CONSTRAINT "guardian_creation_drops_closed_check" CHECK (("members"."guardian_creation_drops"."status" = 'imported') = ("members"."guardian_creation_drops"."imported_at" is not null) and ("members"."guardian_creation_drops"."status" = 'canceled') = ("members"."guardian_creation_drops"."canceled_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "members"."parent_controls" ADD COLUMN "pinta_paper_size" text DEFAULT 'media' NOT NULL;--> statement-breakpoint
CREATE INDEX "guardian_creation_drops_pending_idx" ON "members"."guardian_creation_drops" USING btree ("profile_id","status","created_at");--> statement-breakpoint
ALTER TABLE "members"."parent_controls" ADD CONSTRAINT "parent_controls_pinta_paper_size_check" CHECK ("members"."parent_controls"."pinta_paper_size" in ('pequena', 'media', 'grande'));