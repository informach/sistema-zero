-- Jornada única (J2, expansão). O drizzle roda as migrations pendentes numa transação só, então as
-- travas desta e o preenchimento da 0243 vão até o commit. Esperar a trava atrás de uma consulta
-- longa enfileiraria todas as aulas da versão em execução: com o limite, o preDeploy falha, a
-- versão anterior segue servindo e o deploy é refeito. As 13 travas saem juntas, numa ordem só.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
LOCK TABLE "members"."course_ratings", "members"."gallery_copy_attempts",
  "members"."learning_attempts", "members"."lesson_block_progress",
  "members"."lesson_completions", "members"."lesson_evidence",
  "members"."lesson_material_downloads", "members"."lesson_navigation",
  "members"."lesson_progress", "members"."lesson_section_progress", "members"."quiz_attempts",
  "members"."studio_lesson_bindings", "members"."studio_submissions"
  IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
ALTER TABLE "members"."course_ratings" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."gallery_copy_attempts" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."learning_attempts" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_block_progress" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_completions" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_evidence" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_material_downloads" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_navigation" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_progress" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."lesson_section_progress" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."quiz_attempts" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."studio_lesson_bindings" ADD COLUMN "subject_kind" text;--> statement-breakpoint
ALTER TABLE "members"."studio_submissions" ADD COLUMN "subject_kind" text;