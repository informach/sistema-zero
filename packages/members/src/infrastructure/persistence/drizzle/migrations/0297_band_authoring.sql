CREATE TABLE "members"."age_band_settings" (
	"band" text PRIMARY KEY NOT NULL,
	"display_name" varchar(30),
	"color" varchar(7),
	"phrase" varchar(200),
	"suggested_grades" jsonb,
	"guide_course_id" uuid,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "age_band_settings_band_check" CHECK ("members"."age_band_settings"."band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador')),
	CONSTRAINT "age_band_settings_color_check" CHECK ("members"."age_band_settings"."color" is null or "members"."age_band_settings"."color" ~ '^#[0-9a-f]{6}$'),
	CONSTRAINT "age_band_settings_grades_check" CHECK ("members"."age_band_settings"."suggested_grades" is null or (jsonb_typeof("members"."age_band_settings"."suggested_grades") = 'array' and "members"."age_band_settings"."suggested_grades" <@ to_jsonb(array['ef1', 'ef2', 'ef3', 'ef4', 'ef5', 'ef6', 'ef7', 'ef8', 'ef9', 'em1', 'em2', 'em3']::text[])))
);
--> statement-breakpoint
CREATE TABLE "members"."course_curriculum_refs" (
	"course_id" uuid NOT NULL,
	"code" varchar(16) NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "course_curriculum_refs_pk" PRIMARY KEY("course_id","code"),
	CONSTRAINT "course_curriculum_refs_code_check" CHECK ("members"."course_curriculum_refs"."code" ~ '^(EI|EF|EM)[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$'),
	CONSTRAINT "course_curriculum_refs_position_check" CHECK ("members"."course_curriculum_refs"."position" between 0 and 19)
);
--> statement-breakpoint
CREATE TABLE "members"."course_socio_skills" (
	"course_id" uuid NOT NULL,
	"skill" text NOT NULL,
	CONSTRAINT "course_socio_skills_pk" PRIMARY KEY("course_id","skill"),
	CONSTRAINT "course_socio_skills_skill_check" CHECK ("members"."course_socio_skills"."skill" in ('reconhecer-o-que-sente', 'persistir-diante-do-erro', 'pedir-ajuda', 'considerar-o-outro', 'esperar-a-vez', 'rever-uma-decisao'))
);
--> statement-breakpoint
CREATE TABLE "members"."learning_areas" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" varchar(60) NOT NULL,
	"from_band" text NOT NULL,
	"to_band" text NOT NULL,
	"audience" text NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_areas_slug_check" CHECK ("members"."learning_areas"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length("members"."learning_areas"."slug") between 2 and 40),
	CONSTRAINT "learning_areas_name_check" CHECK (char_length(btrim("members"."learning_areas"."name")) between 2 and 60),
	CONSTRAINT "learning_areas_bands_check" CHECK ("members"."learning_areas"."from_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador') and "members"."learning_areas"."to_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador') and array_position(array['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']::text[], "members"."learning_areas"."from_band") <= array_position(array['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']::text[], "members"."learning_areas"."to_band")),
	CONSTRAINT "learning_areas_audience_check" CHECK ("members"."learning_areas"."audience" in ('learners', 'parents') and ("members"."learning_areas"."audience" = 'learners' or "members"."learning_areas"."from_band" = 'realizador')),
	CONSTRAINT "learning_areas_sort_check" CHECK ("members"."learning_areas"."sort_order" between 0 and 999)
);
--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "age_band" text;--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "all_ages" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "primary_area_slug" text;--> statement-breakpoint
ALTER TABLE "members"."courses" ADD COLUMN "support_course_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."age_band_settings" ADD CONSTRAINT "age_band_settings_guide_course_id_courses_id_fk" FOREIGN KEY ("guide_course_id") REFERENCES "members"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."course_curriculum_refs" ADD CONSTRAINT "course_curriculum_refs_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."course_socio_skills" ADD CONSTRAINT "course_socio_skills_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "course_curriculum_refs_position_uq" ON "members"."course_curriculum_refs" USING btree ("course_id","position");--> statement-breakpoint
ALTER TABLE "members"."courses" ADD CONSTRAINT "courses_primary_area_slug_learning_areas_slug_fk" FOREIGN KEY ("primary_area_slug") REFERENCES "members"."learning_areas"("slug") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."courses" ADD CONSTRAINT "courses_support_course_id_courses_id_fk" FOREIGN KEY ("support_course_id") REFERENCES "members"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "courses_age_band_idx" ON "members"."courses" USING btree ("age_band");--> statement-breakpoint
ALTER TABLE "members"."courses" ADD CONSTRAINT "courses_age_band_check" CHECK ("members"."courses"."age_band" is null or "members"."courses"."age_band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'));--> statement-breakpoint
ALTER TABLE "members"."courses" ADD CONSTRAINT "courses_support_course_check" CHECK ("members"."courses"."support_course_id" is distinct from "members"."courses"."id");--> statement-breakpoint
-- As áreas da proposta (iguais a `DEFAULT_LEARNING_AREAS` do core; um teste confere). Depois, a
-- equipe edita no admin.
INSERT INTO "members"."learning_areas" ("slug", "name", "from_band", "to_band", "audience", "sort_order") VALUES
  ('criacao-de-jogos', 'Criação de Jogos', 'faisca', 'realizador', 'learners', 0),
  ('computacao', 'Computação', 'faisca', 'visionario', 'learners', 10),
  ('matematica', 'Matemática', 'faisca', 'visionario', 'learners', 20),
  ('lingua-portuguesa', 'Língua Portuguesa', 'faisca', 'visionario', 'learners', 30),
  ('ciencias', 'Ciências', 'explorador', 'visionario', 'learners', 40),
  ('arte', 'Arte', 'faisca', 'visionario', 'learners', 50),
  ('emocoes-e-convivencia', 'Emoções e convivência', 'faisca', 'visionario', 'learners', 60),
  ('para-pais', 'Para pais', 'realizador', 'realizador', 'parents', 70)
ON CONFLICT ("slug") DO NOTHING;
