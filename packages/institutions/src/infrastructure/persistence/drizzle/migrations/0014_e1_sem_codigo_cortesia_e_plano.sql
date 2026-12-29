ALTER TABLE "institutions"."courtesies" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_counts" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_grants" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "institutions"."courtesies" CASCADE;--> statement-breakpoint
DROP TABLE "institutions"."courtesy_counts" CASCADE;--> statement-breakpoint
DROP TABLE "institutions"."courtesy_grants" CASCADE;--> statement-breakpoint
DROP TABLE "institutions"."enrollment_plans" CASCADE;--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" DROP CONSTRAINT "enrollments_code_id_institution_codes_id_fk";
--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ALTER COLUMN "code_id" DROP NOT NULL;