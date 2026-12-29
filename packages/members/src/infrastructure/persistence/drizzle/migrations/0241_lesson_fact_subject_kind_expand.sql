-- Jornada única (J2, expansão). O drizzle roda as migrations pendentes numa transação só, então as
-- travas desta e o preenchimento da 0243 vão até o commit. Esperar a trava atrás de uma consulta
-- longa enfileiraria todas as aulas da versão em execução: com o limite, o preDeploy falha, a
-- versão anterior segue servindo e o deploy é refeito. (Sem `LOCK TABLE`: as provas que aplicam
-- o histórico comando a comando, fora de transação, não o aceitam; o `SET LOCAL` ali só avisa.)
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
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