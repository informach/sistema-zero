-- Isolamento das tabelas da escola (Sistema Zero Escola, lote E2), no molde da 0010_assignments_rls.
-- Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- A escola (o espaço, papel institutions_tenant) LÊ todas as linhas dela e GRAVA só o que organiza
-- a unidade:
-- school_years: lê, cria e muda (nome, datas e situação). Nunca apaga (encerra).
-- classes: lê, cria e muda (nome, turno, até quantos alunos, a regra do Zappy no médio e encerrar).
--   Nunca apaga. A FK composta recusa a turma no ano letivo de outra escola, também na equipe.
-- class_teachers: lê, põe e tira quem dá aula na turma (a FK composta recusa a turma de outra
--   escola, também na equipe).
-- contracts, contract_modules, charges e implantation_steps: o espaço só LÊ. Quem grava é a equipe
--   do Sistema Zero (Admin, papel institutions_staff): a escola não muda vagas, preço, cobrança nem
--   a implantação.
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001. A coluna nova `unit_name` da
-- `institutions` é só lida pelo espaço (a permissão de escrita por coluna da 0008 não muda).
GRANT SELECT, INSERT, UPDATE ON "institutions"."school_years" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."school_years" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."school_years" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "school_years_tenant_isolation" ON "institutions"."school_years"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "school_years_staff_all" ON "institutions"."school_years"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."classes" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."classes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."classes" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "classes_tenant_isolation" ON "institutions"."classes"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "classes_staff_all" ON "institutions"."classes"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON "institutions"."class_teachers" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."class_teachers" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."class_teachers" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "class_teachers_tenant_isolation" ON "institutions"."class_teachers"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "class_teachers_staff_all" ON "institutions"."class_teachers"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT ON "institutions"."contracts" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."contracts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."contracts" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "contracts_tenant_isolation" ON "institutions"."contracts"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "contracts_staff_all" ON "institutions"."contracts"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT ON "institutions"."contract_modules" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."contract_modules" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."contract_modules" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "contract_modules_tenant_isolation" ON "institutions"."contract_modules"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "contract_modules_staff_all" ON "institutions"."contract_modules"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT ON "institutions"."charges" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."charges" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."charges" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "charges_tenant_isolation" ON "institutions"."charges"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "charges_staff_all" ON "institutions"."charges"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT ON "institutions"."implantation_steps" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."implantation_steps" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."implantation_steps" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "implantation_steps_tenant_isolation" ON "institutions"."implantation_steps"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "implantation_steps_staff_all" ON "institutions"."implantation_steps"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
