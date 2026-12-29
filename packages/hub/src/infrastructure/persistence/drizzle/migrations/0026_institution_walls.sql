CREATE TABLE IF NOT EXISTS "hub"."wall_participants" (
	"space_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wall_participants_space_id_profile_id_pk" PRIMARY KEY("space_id","profile_id")
);
--> statement-breakpoint
ALTER TABLE "hub"."channels" ADD COLUMN IF NOT EXISTS "segment" text;--> statement-breakpoint
ALTER TABLE "hub"."comments" ADD COLUMN IF NOT EXISTS "moderation_source" text;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "wall_kind" text;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "institution_kind" text;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "institution_name" varchar(160);--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "institution_status" text;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "wall_open" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "hub"."spaces" ADD COLUMN IF NOT EXISTS "institution_sync_version" bigint;--> statement-breakpoint
ALTER TABLE "hub"."threads" ADD COLUMN IF NOT EXISTS "moderation_source" text;--> statement-breakpoint
ALTER TABLE "hub"."threads" ADD COLUMN IF NOT EXISTS "author_grade" text;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."wall_participants" ADD CONSTRAINT "wall_participants_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "hub"."spaces"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "spaces_institution_uq" ON "hub"."spaces" USING btree ("institution_id") WHERE "hub"."spaces"."institution_id" is not null;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."channels" ADD CONSTRAINT "channels_segment_check" CHECK ("hub"."channels"."segment" is null or "hub"."channels"."segment" in ('anos-iniciais', 'anos-finais', 'ensino-medio'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."comments" ADD CONSTRAINT "comments_moderation_source_check" CHECK ("hub"."comments"."moderation_source" is null or "hub"."comments"."moderation_source" in ('equipe', 'instituicao'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."spaces" ADD CONSTRAINT "spaces_wall_kind_check" CHECK ("hub"."spaces"."wall_kind" is null or "hub"."spaces"."wall_kind" in ('criadores', 'instituicao'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."spaces" ADD CONSTRAINT "spaces_institution_kind_check" CHECK ("hub"."spaces"."institution_kind" is null or "hub"."spaces"."institution_kind" in ('escola', 'clinica', 'parceira'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."spaces" ADD CONSTRAINT "spaces_institution_status_check" CHECK ("hub"."spaces"."institution_status" is null or "hub"."spaces"."institution_status" in ('em_uso', 'pausada', 'encerrada'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."spaces" ADD CONSTRAINT "spaces_institution_wall_check" CHECK ((coalesce("hub"."spaces"."wall_kind", '') = 'instituicao') = ("hub"."spaces"."institution_id" is not null) and ("hub"."spaces"."institution_id" is null or ("hub"."spaces"."institution_kind" is not null and "hub"."spaces"."institution_name" is not null and "hub"."spaces"."institution_status" is not null and "hub"."spaces"."institution_sync_version" is not null)));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."threads" ADD CONSTRAINT "threads_author_grade_check" CHECK ("hub"."threads"."author_grade" is null or "hub"."threads"."author_grade" in ('ef1', 'ef2', 'ef3', 'ef4', 'ef5', 'ef6', 'ef7', 'ef8', 'ef9', 'em1', 'em2', 'em3'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."threads" ADD CONSTRAINT "threads_moderation_source_check" CHECK ("hub"."threads"."moderation_source" is null or "hub"."threads"."moderation_source" in ('equipe', 'instituicao'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
