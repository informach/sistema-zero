-- Isolamento das inscrições pelo código (Famílias e Escolas, lote 14), no molde da
-- 0001_tenant_isolation. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- enrollments: o espaço da instituição lê e grava as inscrições DELA (a família grava pela
--   instituição do código, e a política garante que a linha cai nela). As rotas do espaço só
--   mostram as confirmadas e as encerradas (lotes 16 e 19).
-- enrollment_plans: de onde veio o plano. A política existe por defesa em profundidade, mas o
--   espaço NÃO recebe permissão nenhuma: lê-la no papel do espaço dá "permission denied", também
--   na própria instituição. A equipe já tem as duas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT, UPDATE ON "institutions"."enrollments" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "enrollments_tenant_isolation" ON "institutions"."enrollments"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "enrollments_staff_all" ON "institutions"."enrollments"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "enrollment_plans_tenant_isolation" ON "institutions"."enrollment_plans"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "enrollment_plans_staff_all" ON "institutions"."enrollment_plans"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
