-- Isolamento da oferta das oficinas da escola (oficinas da escola E-3), no molde da
-- 0027_e2_educator_delegations_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- A escola (o espaço, papel institutions_tenant) só alcança as linhas dela:
-- workshop_offerings: lê, cria e muda o formato, o título, as orientações, o recorte, a versão, a
--   situação e quem mudou. O curso, o título do curso, quem criou e a criação nunca mudam (trocar de
--   curso é outra oferta). Nunca apaga (arquiva).
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT ON "institutions"."workshop_offerings" TO institutions_tenant;
--> statement-breakpoint
GRANT UPDATE ("format", "title", "logistics", "lessons", "version", "status", "updated_by", "updated_at") ON "institutions"."workshop_offerings" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_offerings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_offerings" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "workshop_offerings_tenant_isolation" ON "institutions"."workshop_offerings"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "workshop_offerings_staff_all" ON "institutions"."workshop_offerings"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
