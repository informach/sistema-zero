CREATE TABLE "hub"."school_wall_posts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"block_id" uuid NOT NULL,
	"source_revision" integer NOT NULL,
	"source_fingerprint" varchar(70) NOT NULL,
	"title" varchar(120) NOT NULL,
	"status" text NOT NULL,
	"reason" varchar(300),
	"request_id" uuid NOT NULL,
	"decided_by_account_id" uuid,
	"decided_role" text,
	"decided_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone NOT NULL,
	"updated_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "school_wall_posts_status_ck" CHECK ("hub"."school_wall_posts"."status" in ('esperando', 'aprovado', 'recusado', 'retirado', 'substituido', 'cancelado')),
	CONSTRAINT "school_wall_posts_revision_ck" CHECK ("hub"."school_wall_posts"."source_revision" > 0),
	CONSTRAINT "school_wall_posts_fingerprint_ck" CHECK ("hub"."school_wall_posts"."source_fingerprint" ~ '^v[12]:[a-f0-9]{64}$'),
	CONSTRAINT "school_wall_posts_title_ck" CHECK (char_length("hub"."school_wall_posts"."title") between 1 and 120),
	CONSTRAINT "school_wall_posts_decision_ck" CHECK (("hub"."school_wall_posts"."status" not in ('aprovado', 'recusado', 'retirado') or ("hub"."school_wall_posts"."decided_at" is not null and "hub"."school_wall_posts"."decided_by_account_id" is not null and "hub"."school_wall_posts"."decided_role" is not null)) and ("hub"."school_wall_posts"."status" <> 'esperando' or ("hub"."school_wall_posts"."decided_at" is null and "hub"."school_wall_posts"."decided_by_account_id" is null and "hub"."school_wall_posts"."decided_role" is null))),
	CONSTRAINT "school_wall_posts_role_ck" CHECK ("hub"."school_wall_posts"."decided_role" is null or "hub"."school_wall_posts"."decided_role" in ('gestao', 'coordenacao', 'professor')),
	CONSTRAINT "school_wall_posts_reason_ck" CHECK ("hub"."school_wall_posts"."reason" is null or ("hub"."school_wall_posts"."status" in ('recusado', 'retirado') and char_length("hub"."school_wall_posts"."reason") between 1 and 300))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "school_wall_posts_request_uq" ON "hub"."school_wall_posts" USING btree ("institution_id","profile_id","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "school_wall_posts_live_uq" ON "hub"."school_wall_posts" USING btree ("institution_id","profile_id","block_id") WHERE "hub"."school_wall_posts"."status" in ('esperando', 'aprovado');--> statement-breakpoint
CREATE INDEX "school_wall_posts_wall_idx" ON "hub"."school_wall_posts" USING btree ("institution_id","status","created_at","id");--> statement-breakpoint
CREATE INDEX "school_wall_posts_author_idx" ON "hub"."school_wall_posts" USING btree ("institution_id","profile_id");