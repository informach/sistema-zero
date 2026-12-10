-- Isolamento da agenda das oficinas da escola (oficinas da escola E-4), no molde da
-- 0029_e3_workshop_offerings_rls. Escrita à mão: o drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- A escola (o espaço, papel institutions_tenant) só alcança as linhas dela:
-- workshop_schedules: lê, agenda e muda SÓ a situação (reagendada ou cancelada) e quem, quando e
--   para qual agenda nova. A oferta, a turma, quem conduz e os encontros nunca mudam numa linha
--   (reagendar é uma linha nova). Nunca apaga. As FKs compostas recusam a oferta e a turma de
--   outra escola, também na equipe.
-- A equipe já tem todas pelo ALTER DEFAULT PRIVILEGES da 0001.
GRANT SELECT, INSERT ON "institutions"."workshop_schedules" TO institutions_tenant;
--> statement-breakpoint
GRANT UPDATE ("status", "replaced_by_id", "cancelled_at", "cancelled_by") ON "institutions"."workshop_schedules" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_schedules" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_schedules" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "workshop_schedules_tenant_isolation" ON "institutions"."workshop_schedules"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "workshop_schedules_staff_all" ON "institutions"."workshop_schedules"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
