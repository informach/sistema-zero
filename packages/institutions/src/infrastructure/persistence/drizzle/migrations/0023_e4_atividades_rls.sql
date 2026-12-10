-- Isolamento das tabelas da atividade da escola, dos recados e da aula em sala (Sistema Zero Escola,
-- lote E4), no molde da 0020_e3_matricula_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW
-- LEVEL SECURITY. A atividade em si é a linha de `assignments` com `class_id` (a 0021): o espaço já
-- tinha SELECT, INSERT, UPDATE em `assignments` (0010), e as colunas novas valem por ela.
--
-- A escola (o espaço, papel institutions_tenant) só alcança as linhas dela:
-- assignment_students: lê, grava quem recebe (atribuir e confirmar quem entrou depois) e muda SÓ o
--   que o aluno abriu (as duas colunas da versão vista: a revisão, a versão de quando recebeu e o
--   "entrou depois" nunca mudam). Nunca apaga. As FKs compostas recusam a atividade e a matrícula de
--   outra escola, também na equipe.
-- assignment_instructions: lê e grava cada versão nova. Nunca muda nem apaga (o histórico fica).
-- assignment_threads: lê e cria a conversa de quem recebeu. Nunca muda nem apaga.
-- assignment_messages: lê e grava o recado; muda SÓ as duas colunas de leitura (o texto, o autor e
--   a data nunca mudam). Nunca apaga.
-- class_sessions: lê, abre e muda (a janela do Zappy e o encerrar). Nunca apaga.
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT ON "institutions"."assignment_students" TO institutions_tenant;
--> statement-breakpoint
GRANT UPDATE ("seen_instruction_version", "first_opened_at") ON "institutions"."assignment_students" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_students" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_students" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_students_tenant_isolation" ON "institutions"."assignment_students"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_students_staff_all" ON "institutions"."assignment_students"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT ON "institutions"."assignment_instructions" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_instructions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_instructions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_instructions_tenant_isolation" ON "institutions"."assignment_instructions"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_instructions_staff_all" ON "institutions"."assignment_instructions"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT ON "institutions"."assignment_threads" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_threads" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_threads" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_threads_tenant_isolation" ON "institutions"."assignment_threads"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_threads_staff_all" ON "institutions"."assignment_threads"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT ON "institutions"."assignment_messages" TO institutions_tenant;
--> statement-breakpoint
GRANT UPDATE ("read_by_student_at", "read_by_teacher_at") ON "institutions"."assignment_messages" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_messages" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_messages" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_messages_tenant_isolation" ON "institutions"."assignment_messages"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_messages_staff_all" ON "institutions"."assignment_messages"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."class_sessions" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."class_sessions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."class_sessions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "class_sessions_tenant_isolation" ON "institutions"."class_sessions"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "class_sessions_staff_all" ON "institutions"."class_sessions"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
