GRANT SELECT, INSERT ON "institutions"."assignment_pedagogical_plans" TO institutions_tenant;
--> statement-breakpoint
REVOKE UPDATE, DELETE ON "institutions"."assignment_pedagogical_plans" FROM institutions_tenant, institutions_staff;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_pedagogical_plans" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_pedagogical_plans" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "assignment_pedagogical_plans_tenant_isolation" ON "institutions"."assignment_pedagogical_plans"
  AS PERMISSIVE FOR ALL TO institutions_tenant
  USING ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid)
  WITH CHECK ("institution_id" = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY "assignment_pedagogical_plans_staff_all" ON "institutions"."assignment_pedagogical_plans"
  AS PERMISSIVE FOR ALL TO institutions_staff USING (true) WITH CHECK (true);
