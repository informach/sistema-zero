-- Trilhas por faixa (T3): a faixa etária da turma e o ranking da turma.
-- As turmas que já existem recebem a faixa sugerida pelo ano escolar (a mesma régua de
-- `suggestedAgeBandForGrade` do core); depois a coluna fica obrigatória.
ALTER TABLE "institutions"."classes" ADD COLUMN "age_band" text;--> statement-breakpoint
UPDATE "institutions"."classes" SET "age_band" = CASE "grade"
  WHEN 'ef1' THEN 'faisca'
  WHEN 'ef2' THEN 'explorador'
  WHEN 'ef3' THEN 'explorador'
  WHEN 'ef4' THEN 'construtor'
  WHEN 'ef5' THEN 'construtor'
  WHEN 'ef6' THEN 'inventor'
  WHEN 'ef7' THEN 'inventor'
  WHEN 'ef8' THEN 'arquiteto'
  WHEN 'ef9' THEN 'arquiteto'
  ELSE 'visionario'
END WHERE "age_band" IS NULL;--> statement-breakpoint
ALTER TABLE "institutions"."classes" ALTER COLUMN "age_band" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "institutions"."classes" ADD COLUMN "ranking_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "institutions"."classes" ADD CONSTRAINT "classes_age_band_check" CHECK ("institutions"."classes"."age_band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario'));--> statement-breakpoint
CREATE INDEX "class_enrollments_profile_idx" ON "institutions"."class_enrollments" USING btree ("profile_id") WHERE "institutions"."class_enrollments"."profile_id" is not null;
