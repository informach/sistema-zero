CREATE TABLE "institutions"."assignment_pedagogical_plans" (
	"assignment_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"plan" jsonb NOT NULL,
	"instruction_version" integer NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_pedagogical_plans_pk" PRIMARY KEY("assignment_id","revision"),
	CONSTRAINT "assignment_pedagogical_plans_revision_check" CHECK ("institutions"."assignment_pedagogical_plans"."revision" >= 1 and "institutions"."assignment_pedagogical_plans"."instruction_version" >= 0)
);
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_pedagogical_plans" ADD CONSTRAINT "assignment_pedagogical_plans_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;