-- Isolamento do plano de cortesia (Famílias e Escolas, lote 16), no molde da
-- 0004_enrollments_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- courtesy_counts: a contagem do dia (só o número). O espaço da instituição só LÊ a dela; quem
--   grava é a equipe (o ciclo diário).
-- courtesies: o espaço lê, indica, cancela e para a renovação das cortesias DELA (a política
--   garante que a linha cai nela).
-- courtesy_grants: cada mês liberado no members. A política existe por defesa em profundidade,
--   mas o espaço NÃO recebe permissão nenhuma: lê-la no papel do espaço dá "permission denied",
--   também na própria instituição. A equipe já tem as três pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT ON "institutions"."courtesy_counts" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_counts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_counts" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "courtesy_counts_tenant_isolation" ON "institutions"."courtesy_counts"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "courtesy_counts_staff_all" ON "institutions"."courtesy_counts"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."courtesies" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."courtesies" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."courtesies" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "courtesies_tenant_isolation" ON "institutions"."courtesies"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "courtesies_staff_all" ON "institutions"."courtesies"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_grants" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_grants" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "courtesy_grants_tenant_isolation" ON "institutions"."courtesy_grants"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "courtesy_grants_staff_all" ON "institutions"."courtesy_grants"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
