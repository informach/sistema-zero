CREATE TABLE "members"."editorial_track_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"track_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"course_id" uuid,
	"activity_id" uuid,
	"position" integer NOT NULL,
	"challenge" boolean DEFAULT false NOT NULL,
	CONSTRAINT "editorial_track_items_kind_check" CHECK (("members"."editorial_track_items"."kind" = 'course' and "members"."editorial_track_items"."course_id" is not null and "members"."editorial_track_items"."activity_id" is null) or ("members"."editorial_track_items"."kind" = 'activity' and "members"."editorial_track_items"."activity_id" is not null and "members"."editorial_track_items"."course_id" is null)),
	CONSTRAINT "editorial_track_items_position_check" CHECK ("members"."editorial_track_items"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "area_slug" text;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "age_band" text;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "next_track_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "goals" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD COLUMN "status" text DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_track_id_editorial_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "members"."editorial_tracks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_items" ADD CONSTRAINT "editorial_track_items_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "members"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_track_items_position_uq" ON "members"."editorial_track_items" USING btree ("track_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_track_items_course_uq" ON "members"."editorial_track_items" USING btree ("track_id","course_id") WHERE "members"."editorial_track_items"."course_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_track_items_activity_uq" ON "members"."editorial_track_items" USING btree ("track_id","activity_id") WHERE "members"."editorial_track_items"."activity_id" is not null;--> statement-breakpoint
CREATE INDEX "editorial_track_items_course_idx" ON "members"."editorial_track_items" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "editorial_track_items_activity_idx" ON "members"."editorial_track_items" USING btree ("activity_id");--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_area_slug_learning_areas_slug_fk" FOREIGN KEY ("area_slug") REFERENCES "members"."learning_areas"("slug") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_next_track_id_editorial_tracks_id_fk" FOREIGN KEY ("next_track_id") REFERENCES "members"."editorial_tracks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "editorial_tracks_band_idx" ON "members"."editorial_tracks" USING btree ("audience","age_band","status");--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_age_band_check" CHECK ("members"."editorial_tracks"."age_band" is null or ("members"."editorial_tracks"."age_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador') and ("members"."editorial_tracks"."audience" = 'adult') = ("members"."editorial_tracks"."age_band" = 'realizador')));--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_status_check" CHECK ("members"."editorial_tracks"."status" in ('draft','published'));--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_goals_check" CHECK (jsonb_typeof("members"."editorial_tracks"."goals") = 'array' and jsonb_array_length("members"."editorial_tracks"."goals") <= 8);--> statement-breakpoint
ALTER TABLE "members"."editorial_tracks" ADD CONSTRAINT "editorial_tracks_next_check" CHECK ("members"."editorial_tracks"."next_track_id" is distinct from "members"."editorial_tracks"."id");--> statement-breakpoint
-- Trilhas por faixa (T6): os cursos das trilhas que já existem viram itens, na mesma ordem.
INSERT INTO "members"."editorial_track_items" ("track_id", "kind", "course_id", "position", "challenge")
SELECT "track_id", 'course', "course_id", "position", false FROM "members"."editorial_track_courses";--> statement-breakpoint
-- As trilhas de adulto viram Realizador; as do Kids ficam livres (faixa nula), para todas as idades.
UPDATE "members"."editorial_tracks" SET "age_band" = 'realizador' WHERE "audience" = 'adult';--> statement-breakpoint
-- A trilha livre "Cursos da Jornada do Criador", nos dois públicos, abre a lista: os cursos
-- publicados da Jornada na ordem da Jornada (degrau, 2D antes de 3D, posição, depois os bônus). Sem
-- curso da Jornada publicado (banco novo), nenhuma trilha vazia é criada.
UPDATE "members"."editorial_tracks" SET "sort_order" = "sort_order" + 1
WHERE EXISTS (
  SELECT 1 FROM "members"."courses"
  WHERE "origin" = 'shared_journey' AND "status" = 'published' AND "modality" = 'recorded'
    AND "learner" = 'child'
);--> statement-breakpoint
WITH "journey" AS (
  SELECT "id", (row_number() OVER (ORDER BY
      array_position(ARRAY['primeiros-passos','iniciante','intermediario','avancado','lenda']::text[], "level"::text),
      "track"::text,
      CASE WHEN "journey_role"::text = 'positioned' THEN 0 ELSE 1 END,
      "career_slot" NULLS LAST,
      "title",
      "id") - 1)::int AS "position"
  FROM "members"."courses"
  WHERE "origin" = 'shared_journey' AND "status" = 'published' AND "modality" = 'recorded'
    AND "learner" = 'child'
),
"tracks" AS (
  INSERT INTO "members"."editorial_tracks"
    ("name", "objective", "audience", "featured", "sort_order", "created_by_user_id", "area_slug", "age_band", "status")
  SELECT 'Cursos da Jornada do Criador',
    'Os cursos da Jornada do Criador, abertos para todas as idades enquanto cada um ganha a sua faixa.',
    "audience", true, 0, '00000000-0000-0000-0000-000000000000', 'criacao-de-jogos', NULL, 'published'
  FROM (VALUES ('kids'), ('adult')) AS "a"("audience")
  WHERE EXISTS (SELECT 1 FROM "journey")
  RETURNING "id"
)
INSERT INTO "members"."editorial_track_items" ("track_id", "kind", "course_id", "position", "challenge")
SELECT "tracks"."id", 'course', "journey"."id", "journey"."position", false
FROM "tracks" CROSS JOIN "journey";
