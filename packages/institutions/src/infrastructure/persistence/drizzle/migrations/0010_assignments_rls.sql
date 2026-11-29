-- Isolamento da tarefa e do plano combinado (Famílias e Escolas, lote 18), no molde da
-- 0006_courtesies_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- assignments: o espaço lê, cria, passa, muda e encerra as tarefas e os planos DELE (a política
--   garante que a linha cai nele). Nunca apaga (o rascunho jogado fora vira `encerrada`).
-- assignment_recipients: as crianças, gravadas ao passar; o espaço lê e insere, nunca muda nem
--   apaga (a FK composta da inscrição recusa a inscrição de outra instituição, também na equipe).
-- assignment_results: o resultado de cada criança. O espaço só LÊ: quem grava é o sistema (o
--   ciclo, pelo papel da equipe), então a instituição não consegue forjar um resultado.
-- A equipe já tem as três pelo ALTER DEFAULT PRIVILEGES da 0001. DELETE em nenhuma para o espaço.
GRANT SELECT, INSERT, UPDATE ON "institutions"."assignments" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignments" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignments_tenant_isolation" ON "institutions"."assignments"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignments_staff_all" ON "institutions"."assignments"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT ON "institutions"."assignment_recipients" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_recipients" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_recipients" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_recipients_tenant_isolation" ON "institutions"."assignment_recipients"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_recipients_staff_all" ON "institutions"."assignment_recipients"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT ON "institutions"."assignment_results" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_results" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_results" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_results_tenant_isolation" ON "institutions"."assignment_results"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_results_staff_all" ON "institutions"."assignment_results"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
