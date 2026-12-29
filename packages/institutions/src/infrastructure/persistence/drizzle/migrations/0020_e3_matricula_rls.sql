-- Isolamento das tabelas da matrícula e da importação (Sistema Zero Escola, lote E3), no molde da
-- 0018_e2_escola_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- A escola (o espaço, papel institutions_tenant) LÊ e GRAVA as três, só as linhas dela:
-- import_batches: lê, cria a prévia e muda (salvar ou descartar). Nunca apaga.
-- learner_registrations: lê, cria o cadastro e muda (a turma da planilha, o e-mail, a situação).
--   Nunca apaga (o apagar em 90 dias é de um ciclo que ainda não existe). As FKs compostas recusam a
--   turma e a planilha de outra escola, também na equipe.
-- class_enrollments: lê, matricula e muda (ativar, encerrar, mudar de turma). Nunca apaga. As FKs
--   compostas recusam a turma e o cadastro de outra escola, também na equipe.
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT, UPDATE ON "institutions"."import_batches" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."import_batches" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."import_batches" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "import_batches_tenant_isolation" ON "institutions"."import_batches"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "import_batches_staff_all" ON "institutions"."import_batches"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."learner_registrations" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."learner_registrations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."learner_registrations" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "learner_registrations_tenant_isolation" ON "institutions"."learner_registrations"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "learner_registrations_staff_all" ON "institutions"."learner_registrations"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."class_enrollments" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."class_enrollments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."class_enrollments" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "class_enrollments_tenant_isolation" ON "institutions"."class_enrollments"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "class_enrollments_staff_all" ON "institutions"."class_enrollments"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
