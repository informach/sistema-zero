ALTER TABLE "hub"."comments" DROP CONSTRAINT IF EXISTS "comments_moderation_source_check";--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hub"."comments" ADD CONSTRAINT "comments_moderation_source_check" CHECK ("hub"."comments"."moderation_source" is null or "hub"."comments"."moderation_source" in ('equipe', 'instituicao', 'troca'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
