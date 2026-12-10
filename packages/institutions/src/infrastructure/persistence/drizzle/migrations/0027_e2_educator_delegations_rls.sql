-- Isolamento da delegação de educador das oficinas da escola (oficinas da escola E-2), no molde da
-- 0023_e4_atividades_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- A escola (o espaço, papel institutions_tenant) só alcança as linhas dela:
-- educator_delegations: lê, concede e revoga (muda SÓ as duas colunas da revogação: as ações, as
--   turmas, os formatos e as datas nunca mudam; mudar é revogar e conceder outra). Nunca apaga.
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT ON "institutions"."educator_delegations" TO institutions_tenant;
--> statement-breakpoint
GRANT UPDATE ("revoked_at", "revoked_by") ON "institutions"."educator_delegations" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."educator_delegations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."educator_delegations" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "educator_delegations_tenant_isolation" ON "institutions"."educator_delegations"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "educator_delegations_staff_all" ON "institutions"."educator_delegations"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
