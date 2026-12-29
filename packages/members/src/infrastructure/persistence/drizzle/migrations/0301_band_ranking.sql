DROP INDEX "members"."league_membership_cohort_idx";--> statement-breakpoint
ALTER TABLE "members"."parent_controls" ALTER COLUMN "ranking" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "members"."parent_controls" ALTER COLUMN "ranking" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD COLUMN "band" text;--> statement-breakpoint
CREATE INDEX "league_membership_band_cohort_idx" ON "members"."league_membership" USING btree ("audience","week_key","band","tier");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "xp_events_audience_created_idx" ON "members"."xp_events" USING btree ("audience","created_at");--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD CONSTRAINT "league_membership_band_check" CHECK ("members"."league_membership"."band" is null or "members"."league_membership"."band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'));--> statement-breakpoint
-- Trilhas por faixa (G1): o ranking segue o padrão da faixa até os pais escolherem. O "ligado" de
-- antes era o padrão da plataforma, não uma escolha guardada à parte: volta ao padrão da faixa
-- (desligado na Faísca). O "desligado" é sempre uma escolha dos pais e fica.
UPDATE "members"."parent_controls" SET "ranking" = NULL WHERE "ranking" = true;
