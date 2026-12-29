-- Lote M do Sistema Zero Escola (08/12/2026): o livro da junção do perfil da escola no da família
-- (profile_merge_receipts, 0038). Só da equipe: o espaço da escola (institutions_tenant) não tem
-- permissão nenhuma nela, e ler dá "permission denied" também na própria escola. As duas políticas
-- existem como em toda tabela do schema (a bateria de isolamento confere). A equipe já tem todas
-- pelo ALTER DEFAULT PRIVILEGES da 0001. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL
-- SECURITY.
ALTER TABLE "institutions"."profile_merge_receipts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."profile_merge_receipts" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "profile_merge_receipts_tenant_isolation" ON "institutions"."profile_merge_receipts"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "profile_merge_receipts_staff_all" ON "institutions"."profile_merge_receipts"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
