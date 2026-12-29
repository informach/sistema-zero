-- Isolamento por instituição no próprio banco (Famílias e Escolas, lote 9). Escrita à mão: o
-- drizzle-kit não escreve FORCE ROW LEVEL SECURITY.
--
-- Dois papéis sem login e sem posse de nada:
--   institutions_tenant: o espaço de UMA instituição; só vê e grava as linhas cujo
--     institution_id é o `app.institution_id` da transação (vazio = nada).
--   institutions_staff: a equipe do Sistema Zero (Admin); vê todas as instituições.
-- O usuário da aplicação recebe os dois papéis e entra em um deles com `SET LOCAL ROLE` em cada
-- transação (`withInstitution` e `withStaff`, em tenant.ts). Com FORCE, o próprio dono das
-- tabelas sem papel não vê nada (quando não é superusuário; o superusuário ignora as políticas,
-- e é por isso que o isolamento só vale dentro do papel).
--
-- Os papéis são do servidor inteiro (não do banco): criados só se faltarem, e a corrida de dois
-- bancos migrando ao mesmo tempo é tolerada.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'institutions_tenant') THEN
    BEGIN
      CREATE ROLE institutions_tenant NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    EXCEPTION WHEN duplicate_object OR unique_violation THEN NULL;
    END;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'institutions_staff') THEN
    BEGIN
      CREATE ROLE institutions_staff NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    EXCEPTION WHEN duplicate_object OR unique_violation THEN NULL;
    END;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  EXECUTE format('GRANT institutions_tenant, institutions_staff TO %I', current_user);
END $$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA "institutions" TO institutions_tenant, institutions_staff;
--> statement-breakpoint
-- A equipe lê e grava tudo; tabela nova do schema nasce com a permissão dela. O espaço da
-- instituição NÃO ganha permissão automática: cada tabela nova diz o que ele pode (esquecer dá
-- "permission denied", nunca vazamento).
ALTER DEFAULT PRIVILEGES IN SCHEMA "institutions"
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO institutions_staff;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "institutions"."institutions",
  "institutions"."institution_codes",
  "institutions"."invitations",
  "institutions"."staff_entries"
  TO institutions_staff;
--> statement-breakpoint
GRANT SELECT ON "institutions"."institutions" TO institutions_tenant;
--> statement-breakpoint
GRANT SELECT ON "institutions"."institution_codes" TO institutions_tenant;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "institutions"."invitations" TO institutions_tenant;
--> statement-breakpoint
GRANT SELECT ON "institutions"."staff_entries" TO institutions_tenant;
--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."institutions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "institutions_tenant_isolation" ON "institutions"."institutions"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "institutions_staff_all" ON "institutions"."institutions"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE "institutions"."institution_codes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."institution_codes" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "institution_codes_tenant_isolation" ON "institutions"."institution_codes"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "institution_codes_staff_all" ON "institutions"."institution_codes"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."invitations" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "invitations_tenant_isolation" ON "institutions"."invitations"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "invitations_staff_all" ON "institutions"."invitations"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE "institutions"."staff_entries" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."staff_entries" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "staff_entries_tenant_isolation" ON "institutions"."staff_entries"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "staff_entries_staff_all" ON "institutions"."staff_entries"
  AS PERMISSIVE FOR ALL TO institutions_staff
  USING (true) WITH CHECK (true);
